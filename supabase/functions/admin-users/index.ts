// Supabase Edge Function: admin-users
// Runs on Supabase's servers (NOT in the browser), so it can safely use the
// service_role key to create logins and block/unblock accounts.
// Only callers whose profile role is 'admin' are allowed.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  // 1) Who is calling? Use THEIR token so RLS applies.
  const caller = createClient(url, anonKey, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: userData } = await caller.auth.getUser()
  if (!userData?.user) return json({ error: 'Not logged in' }, 401)
  const { data: me } = await caller.from('profiles').select('role, is_active').eq('id', userData.user.id).single()
  if (me?.role !== 'admin' || !me?.is_active) return json({ error: 'Only admins can manage accounts' }, 403)

  // 2) Admin client (service role) - bypasses RLS, used only after the check above.
  const admin = createClient(url, serviceKey)
  const body = await req.json().catch(() => ({}))

  try {
    if (body.action === 'create_employee') {
      const { email, password, full_name, contact_number, specialty, years_experience, commission_rate, bio, service_ids } = body
      if (!email || !password || !full_name) return json({ error: 'Name, email and password are required' }, 400)
      if (String(password).length < 8) return json({ error: 'Password must be at least 8 characters' }, 400)

      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name, contact_number },
      })
      if (createErr) return json({ error: createErr.message }, 400)
      const userId = created.user.id // the handle_new_user trigger already created the profile

      await admin.from('profiles').update({ role: 'employee' }).eq('id', userId)
      const { data: emp, error: empErr } = await admin.from('employees').insert({
        profile_id: userId, specialty, years_experience: years_experience ?? 0, bio,
        commission_rate: commission_rate ?? 40,
      }).select().single()
      if (empErr) {
        await admin.auth.admin.deleteUser(userId) // roll back the login
        return json({ error: empErr.message }, 400)
      }
      if (Array.isArray(service_ids) && service_ids.length) {
        await admin.from('employee_services').insert(service_ids.map((service_id: number) => ({ employee_id: emp.id, service_id })))
      }
      // default schedule: Monday-Saturday 8 AM - 8 PM (admin can edit it)
      await admin.from('employee_schedules').insert(
        [1, 2, 3, 4, 5, 6].map((d) => ({ employee_id: emp.id, day_of_week: d, start_time: '08:00', end_time: '20:00' })),
      )
      return json({ employee_id: emp.id, user_id: userId })
    }

    if (body.action === 'set_active') {
      const { user_id, is_active } = body
      if (!user_id) return json({ error: 'user_id is required' }, 400)
      if (user_id === userData.user.id) return json({ error: 'You cannot deactivate your own account' }, 400)
      await admin.from('profiles').update({ is_active: !!is_active }).eq('id', user_id)
      await admin.from('employees').update({ is_active: !!is_active }).eq('profile_id', user_id)
      // ban_duration blocks logging in; 'none' lifts the ban
      const { error } = await admin.auth.admin.updateUserById(user_id, { ban_duration: is_active ? 'none' : '876000h' })
      if (error) return json({ error: error.message }, 400)
      return json({ ok: true })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
