-- =====================================================================
-- TrimTrack DEMO ACCOUNTS (mock people for testing and Appendix C)
-- Run once in the Supabase SQL Editor AFTER schema.sql and seed.sql.
-- Replace every 'CHANGE-ME-...' password before running.
-- Creates confirmed Supabase Auth users, then sets roles and employee details.
-- =====================================================================
create or replace function pg_temp.make_user(p_email text, p_password text, p_meta jsonb)
returns uuid language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', p_meta, now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true),
          'email', now(), now(), now());
  return v_id;   -- the on_auth_user_created trigger has already created the profile
end $$;

do $$
declare v uuid; v_emp bigint;
begin
  -- admin
  v := pg_temp.make_user('admin@trimtrack.demo', 'CHANGE-ME-ADMIN', '{"full_name":"Shop Admin","contact_number":"09170000001"}');
  update public.profiles set role = 'admin' where id = v;

  -- customer
  perform pg_temp.make_user('customer@trimtrack.demo', 'CHANGE-ME-CUSTOMER',
    '{"full_name":"Carla Cruz","contact_number":"09170000002","sex":"female"}');
end $$;

-- employees: (email, password, name, menu, specialty, years, rate, bio)
do $$
declare r record; v uuid; v_emp bigint;
begin
  for r in select * from (values
    ('marco@trimtrack.demo', 'CHANGE-ME-MARCO', 'Marco Reyes',  'Men''s Barbershop', 'Fades and Tapers', 8, 40,
     'Marco is a skilled barber specializing in clean fades and precise tapers.'),
    ('james@trimtrack.demo', 'CHANGE-ME-JAMES', 'James Santos', 'Men''s Barbershop', 'Classic Cuts and Shaves', 5, 35,
     'James keeps it classic: sharp cuts, hot towel shaves and tidy beards.'),
    ('jai@trimtrack.demo',   'CHANGE-ME-JAI',   'Jai Morales',  'Women''s Salon',    'Color and Styling', 6, 40,
     'Jai loves bold color, soft balayage and polished blowouts.'),
    ('fe@trimtrack.demo',    'CHANGE-ME-FE',    'Fe Ramos',     'Women''s Salon',    'Nails and Treatments', 4, 35,
     'Fe takes care of nails and hair treatments with a gentle touch.')
  ) as t(email, pw, name, menu, specialty, yrs, rate, bio)
  loop
    v := pg_temp.make_user(r.email, r.pw, jsonb_build_object('full_name', r.name, 'contact_number', '09171112222'));
    update public.profiles set role = 'employee' where id = v;
    insert into public.employees (profile_id, specialty, years_experience, commission_rate, bio)
    values (v, r.specialty, r.yrs, r.rate, r.bio) returning id into v_emp;
    insert into public.employee_services (employee_id, service_id)
    select v_emp, s.id from public.services s join public.service_categories c on c.id = s.category_id where c.name = r.menu;
    -- Monday to Saturday, 8 AM - 8 PM
    insert into public.employee_schedules (employee_id, day_of_week, start_time, end_time)
    select v_emp, d, '08:00', '20:00' from generate_series(1, 6) d;
  end loop;
end $$;

-- Stylist photos (free Unsplash images, stand-ins until real staff photos are uploaded from Admin > Employees)
update public.employees e set photo_url = 'https://images.unsplash.com/photo-' || v.id || '?w=600&h=750&fit=crop&crop=faces,top&auto=format&q=80'
from public.profiles p, (values ('marco@trimtrack.demo','1553521041-d168abd31de3'),('james@trimtrack.demo','1598524374912-6b0b0bab43dd'),
 ('jai@trimtrack.demo','1595475716260-0f2c35f5a40f'),('fe@trimtrack.demo','1659355750609-7f3d2c912c3e')) as v(email, id)
where p.id = e.profile_id and p.email = v.email;
