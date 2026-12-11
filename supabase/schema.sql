-- =====================================================================
-- TrimTrack - Barbershop & Salon Appointment Booking and Management
-- supabase/schema.sql  (run top to bottom in the Supabase SQL Editor)
--
-- Contents
--   0. Extensions
--   1. Tables (3NF) with PK / FK / NOT NULL / UNIQUE / CHECK constraints
--   2. Helper functions used by RLS policies
--   3. Triggers + trigger functions (business rules)
--   4. Booking functions (RPC): availability + create_booking
--   5. Views (dashboard, reports, details)
--   6. Row Level Security: enable on EVERY table + policies
--   7. Grants
--   8. Storage buckets + policies
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. EXTENSIONS
-- btree_gist lets one EXCLUDE constraint mix "=" (employee) and "&&" (time overlap).
-- ---------------------------------------------------------------------
create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;


-- =====================================================================
-- 1. TABLES
-- =====================================================================

-- 1.1 profiles: one row per login (auth.users). Holds the ROLE.
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text not null check (length(trim(full_name)) > 0),
  email          text not null unique,
  contact_number text,
  sex            text check (sex in ('male', 'female', 'prefer_not_to_say')),
  role           text not null default 'customer' check (role in ('customer', 'employee', 'admin')),
  avatar_url     text,
  is_active      boolean not null default true,
  email_verified_at timestamptz,  -- copy of auth.users.email_confirmed_at, set only by trigger 3.11
  marketing_opt_out boolean not null default false,  -- true = no reminder/promo emails
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 1.2 employees: work details of a barber/stylist (1:1 with profiles)
create table public.employees (
  id               bigint generated always as identity primary key,
  profile_id       uuid not null unique references public.profiles (id) on delete restrict,
  specialty        text,
  years_experience int not null default 0 check (years_experience >= 0),
  bio              text,
  photo_url        text,
  commission_rate  numeric(5, 2) not null default 40 check (commission_rate between 0 and 100),
  is_active        boolean not null default true,
  created_at       timestamptz not null default now()
);

-- 1.3 service_categories: e.g. "Men's Barbershop", "Women's Salon"
create table public.service_categories (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  description text,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

-- 1.4 services: bookable services
create table public.services (
  id               bigint generated always as identity primary key,
  category_id      bigint not null references public.service_categories (id) on delete restrict,
  name             text not null,
  description      text,
  price            numeric(10, 2) not null check (price > 0),
  duration_minutes int not null check (duration_minutes > 0),
  is_active        boolean not null default true,
  is_coloring_service boolean not null default false,  -- true = customer picks a hair color when booking it
  created_at       timestamptz not null default now(),
  unique (category_id, name)
);

-- 1.5 service_length_prices: price by hair length (e.g. Blowout)
create table public.service_length_prices (
  service_id  bigint not null references public.services (id) on delete cascade,
  hair_length text not null check (hair_length in ('short', 'medium', 'long')),
  price       numeric(10, 2) not null check (price > 0),
  created_at  timestamptz not null default now(),
  primary key (service_id, hair_length)
);

-- 1.6 employee_services: M:N JUNCTION - which employee can perform which service
create table public.employee_services (
  employee_id bigint not null references public.employees (id) on delete cascade,
  service_id  bigint not null references public.services (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (employee_id, service_id)
);

-- 1.7 hairstyle_categories: Fade, Taper, Classic, Modern, Layered...
create table public.hairstyle_categories (
  id         bigint generated always as identity primary key,
  name       text not null unique,
  created_at timestamptz not null default now()
);

-- 1.8 hairstyles: gallery items
create table public.hairstyles (
  id          bigint generated always as identity primary key,
  category_id bigint not null references public.hairstyle_categories (id) on delete restrict,
  name        text not null,
  description text,
  image_url   text not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (category_id, name)
);

-- 1.9 hairstyle_services: M:N JUNCTION - which hairstyles belong to which service
create table public.hairstyle_services (
  hairstyle_id bigint not null references public.hairstyles (id) on delete cascade,
  service_id   bigint not null references public.services (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (hairstyle_id, service_id)
);

-- 1.9b hair_colors: colors a customer can pick when booking a coloring service (admin managed)
create table public.hair_colors (
  id         bigint generated always as identity primary key,
  name       text not null unique check (length(trim(name)) > 0),
  hex_code   text not null check (hex_code ~ '^#[0-9A-Fa-f]{6}$'),  -- swatch shown to the customer
  is_active  boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 1.10 appointments: one booking (the main transaction)
create table public.appointments (
  id                   bigint generated always as identity primary key,
  customer_id          uuid not null references public.profiles (id) on delete restrict,
  employee_id          bigint not null references public.employees (id) on delete restrict,
  hairstyle_id         bigint references public.hairstyles (id) on delete set null,
  hair_color_id        bigint references public.hair_colors (id) on delete set null,
  start_at             timestamptz not null,
  end_at               timestamptz not null,
  status               text not null default 'pending'
                       check (status in ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected')),
  hair_length          text check (hair_length in ('short', 'medium', 'long')),
  notes                text,
  reference_image_path text,
  status_reason        text,
  discount_amount      numeric(10, 2) not null default 0 check (discount_amount >= 0),  -- welcome-back discount (payments.amount already has it subtracted)
  created_at           timestamptz not null default now(),   -- "date and time booked"
  updated_at           timestamptz not null default now(),
  check (end_at > start_at),
  -- NO DOUBLE BOOKING: the same employee can't have two ACTIVE appointments whose times overlap.
  constraint appointments_no_overlap exclude using gist (
    employee_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status in ('pending', 'confirmed', 'in_progress'))
);
create index appointments_customer_idx on public.appointments (customer_id);
create index appointments_start_idx on public.appointments (start_at);

-- 1.11 appointment_services: M:N JUNCTION - services inside a booking.
-- price/duration "at booking" are historical facts (the service price may change later).
create table public.appointment_services (
  appointment_id      bigint not null references public.appointments (id) on delete cascade,
  service_id          bigint not null references public.services (id) on delete restrict,
  price_at_booking    numeric(10, 2) not null check (price_at_booking >= 0),
  duration_at_booking int not null check (duration_at_booking > 0),
  primary key (appointment_id, service_id)
);

-- 1.12 payments: one payment record per appointment
create table public.payments (
  id             bigint generated always as identity primary key,
  appointment_id bigint not null unique references public.appointments (id) on delete restrict,
  amount         numeric(10, 2) not null check (amount >= 0),
  method         text check (method in ('cash', 'gcash', 'card')),
  reference_no   text,
  status         text not null default 'unpaid' check (status in ('unpaid', 'paid', 'refunded')),
  paid_at        timestamptz,
  recorded_by    uuid references public.profiles (id) on delete set null,
  receipt_no     text unique,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (status = 'unpaid' or method is not null)
);

-- 1.13 commissions: employee earning for a COMPLETED appointment.
-- Amount is NOT stored (it is derived) - see v_commission_details.
create table public.commissions (
  id             bigint generated always as identity primary key,
  appointment_id bigint not null unique references public.appointments (id) on delete restrict,
  employee_id    bigint not null references public.employees (id) on delete restrict,
  rate_applied   numeric(5, 2) not null check (rate_applied between 0 and 100),
  status         text not null default 'pending' check (status in ('pending', 'paid')),
  paid_at        timestamptz,
  paid_by        uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

-- 1.14 employee_schedules: weekly working hours (0 = Sunday ... 6 = Saturday)
create table public.employee_schedules (
  id          bigint generated always as identity primary key,
  employee_id bigint not null references public.employees (id) on delete cascade,
  day_of_week int not null check (day_of_week between 0 and 6),
  start_time  time not null,
  end_time    time not null,
  created_at  timestamptz not null default now(),
  check (end_time > start_time),
  unique (employee_id, day_of_week)
);

-- 1.15 schedule_blocks: breaks, holidays, time off. employee_id NULL = whole shop closed.
create table public.schedule_blocks (
  id          bigint generated always as identity primary key,
  employee_id bigint references public.employees (id) on delete cascade,
  start_at    timestamptz not null,
  end_at      timestamptz not null,
  reason      text not null,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  check (end_at > start_at)
);

-- 1.16 schedule_requests: employee asks for a schedule change or time off
create table public.schedule_requests (
  id           bigint generated always as identity primary key,
  employee_id  bigint not null references public.employees (id) on delete cascade,
  request_type text not null check (request_type in ('schedule_change', 'time_off')),
  start_at     timestamptz not null,
  end_at       timestamptz not null,
  reason       text not null check (length(trim(reason)) > 0),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by  uuid references public.profiles (id) on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now(),
  check (end_at > start_at)
);

-- 1.17 notifications: in-app messages
create table public.notifications (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  appointment_id bigint references public.appointments (id) on delete cascade,
  type           text not null check (type in (
                   'booking_submitted', 'booking_approved', 'booking_rejected', 'booking_cancelled',
                   'booking_completed', 'booking_rescheduled', 'new_booking', 'booking_assigned',
                   'schedule_request', 'reminder')),
  message        text not null,
  is_read        boolean not null default false,
  created_at     timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, is_read);

-- 1.18 shop_settings: single row (id = 1) with shop info and booking policies
create table public.shop_settings (
  id                        int primary key default 1 check (id = 1),
  shop_name                 text not null default 'TrimTrack',
  address                   text,
  contact_number            text,
  email                     text,
  facebook_url              text,
  instagram_url             text,
  opening_time              time not null default '08:00',
  closing_time              time not null default '22:00',
  break_start               time,
  break_end                 time,
  slot_interval_minutes     int not null default 30 check (slot_interval_minutes in (15, 30, 60)),
  cancellation_cutoff_hours int not null default 2 check (cancellation_cutoff_hours >= 0),
  default_commission_rate   numeric(5, 2) not null default 40 check (default_commission_rate between 0 and 100),
  winback_discount_percent  numeric(5, 2) not null default 10 check (winback_discount_percent between 1 and 100),  -- welcome-back promo
  winback_valid_days        int not null default 14 check (winback_valid_days between 1 and 365),
  updated_at                timestamptz not null default now(),
  check (closing_time > opening_time),
  check ((break_start is null and break_end is null) or (break_end > break_start))
);

-- 1.19 reviews (Priority 3): rating for a completed appointment
create table public.reviews (
  id             bigint generated always as identity primary key,
  appointment_id bigint not null unique references public.appointments (id) on delete cascade,
  rating         int not null check (rating between 1 and 5),
  comment        text,
  created_at     timestamptz not null default now()
);


-- =====================================================================
-- 2. HELPER FUNCTIONS (used inside RLS policies)
-- SECURITY DEFINER = runs with the owner's rights, so checking the
-- caller's role does not trigger the profiles policies again (no recursion).
-- =====================================================================
create or replace function public.current_role_name()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role_name() = 'admin', false)
$$;

create or replace function public.current_employee_id()
returns bigint language sql stable security definer set search_path = public as $$
  select e.id from public.employees e where e.profile_id = auth.uid()
$$;


-- =====================================================================
-- 3. TRIGGERS
-- =====================================================================

-- 3.1 Create a profile automatically when someone signs up (instructor's example).
-- New users are ALWAYS customers; only an admin can change a role.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, contact_number, sex, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New User'),
    new.email,
    new.raw_user_meta_data ->> 'contact_number',
    nullif(new.raw_user_meta_data ->> 'sex', ''),
    'customer'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3.2 Keep updated_at current
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- 3.3 Users cannot change their own role / active flag / email (only admins can),
-- and NOBODY can change email_verified_at through the API (only Supabase Auth, via 3.11).
-- auth.uid() is NULL when run from the SQL Editor, Supabase Auth itself, or an Edge Function with the service key.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    if new.email_verified_at is distinct from old.email_verified_at then
      raise exception 'Email verification status is set by Supabase Auth only';
    end if;
    if not public.is_admin() and (
         new.role is distinct from old.role
      or new.is_active is distinct from old.is_active
      or new.email is distinct from old.email) then
      raise exception 'Only an admin can change role, status or email';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_fields before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 3.4 Appointment status rules (see the Status rules table in the plan).
create or replace function public.validate_appointment_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role    text := public.current_role_name();
  v_cutoff  int;
  v_allowed boolean := false;
begin
  -- SQL Editor / service key (no logged-in user): allow, used for maintenance only
  if auth.uid() is null then
    return new;
  end if;

  -- Final statuses can never change
  if old.status in ('completed', 'cancelled', 'rejected') and new.status <> old.status then
    raise exception 'A % appointment can no longer be changed', old.status;
  end if;

  -- Only admins may change anything other than the status (e.g. reschedule)
  if v_role <> 'admin' and (
       new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at
    or new.employee_id is distinct from old.employee_id or new.customer_id is distinct from old.customer_id
    or new.hairstyle_id is distinct from old.hairstyle_id or new.notes is distinct from old.notes
    or new.hair_length is distinct from old.hair_length) then
    raise exception 'Only an admin can edit appointment details';
  end if;

  -- Rescheduling: only pending/confirmed bookings, and the new time must be bookable
  if new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at
     or new.employee_id is distinct from old.employee_id then
    if old.status not in ('pending', 'confirmed') then
      raise exception 'Only pending or confirmed appointments can be rescheduled';
    end if;
    if not public.is_slot_bookable(new.employee_id, new.start_at, new.end_at, new.id) then
      raise exception 'The new time is outside working hours or blocked';
    end if;
  end if;

  if new.status = old.status then
    return new;
  end if;

  -- Who may move the status from -> to
  if v_role = 'admin' then
    v_allowed := (old.status, new.status) in (
      ('pending', 'confirmed'), ('pending', 'rejected'), ('pending', 'cancelled'),
      ('confirmed', 'in_progress'), ('confirmed', 'cancelled'), ('in_progress', 'completed'));
  elsif v_role = 'employee' then
    v_allowed := old.employee_id = public.current_employee_id()
      and (old.status, new.status) in (('confirmed', 'in_progress'), ('in_progress', 'completed'));
  elsif v_role = 'customer' then
    select cancellation_cutoff_hours into v_cutoff from public.shop_settings where id = 1;
    v_allowed := old.customer_id = auth.uid()
      and new.status = 'cancelled' and old.status in ('pending', 'confirmed')
      and old.start_at - now() >= make_interval(hours => coalesce(v_cutoff, 0));
    if not v_allowed and new.status = 'cancelled' then
      raise exception 'Appointments can only be cancelled at least % hour(s) before the start time', coalesce(v_cutoff, 0);
    end if;
  end if;

  if not v_allowed then
    raise exception 'Status change from % to % is not allowed', old.status, new.status;
  end if;

  -- A paid booking must be refunded before it is cancelled
  if new.status in ('cancelled', 'rejected')
     and exists (select 1 from public.payments p where p.appointment_id = new.id and p.status = 'paid') then
    raise exception 'This booking is already paid. Refund the payment before cancelling.';
  end if;

  return new;
end;
$$;

create trigger appointments_validate before update on public.appointments
  for each row execute function public.validate_appointment_change();

-- 3.5 COMMISSION: created ONLY when an appointment becomes completed.
create or replace function public.create_commission_on_complete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and old.status <> 'completed' then
    insert into public.commissions (appointment_id, employee_id, rate_applied)
    select new.id, new.employee_id, e.commission_rate
    from public.employees e where e.id = new.employee_id
    on conflict (appointment_id) do nothing;
  end if;
  return new;
end;
$$;

create trigger appointments_commission after update of status on public.appointments
  for each row execute function public.create_commission_on_complete();

-- 3.6 NOTIFICATIONS: written automatically when bookings are created or change status.
create or replace function public.notify_appointment_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_when text := to_char(new.start_at at time zone 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM');
  v_employee_user uuid;
begin
  select profile_id into v_employee_user from public.employees where id = new.employee_id;

  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, appointment_id, type, message)
    values (new.customer_id, new.id, 'booking_submitted',
            'Your booking request for ' || v_when || ' was submitted and is waiting for approval.');
    insert into public.notifications (user_id, appointment_id, type, message)
    select p.id, new.id, 'new_booking', 'New booking request for ' || v_when || '.'
    from public.profiles p where p.role = 'admin' and p.is_active;
    return new;
  end if;

  if new.status <> old.status then
    insert into public.notifications (user_id, appointment_id, type, message)
    select new.customer_id, new.id, t.type, t.msg
    from (values
      ('confirmed', 'booking_approved',  'Your booking on ' || v_when || ' was confirmed.'),
      ('rejected',  'booking_rejected',  'Your booking on ' || v_when || ' was declined.' || coalesce(' Reason: ' || new.status_reason, '')),
      ('cancelled', 'booking_cancelled', 'Your booking on ' || v_when || ' was cancelled.'),
      ('completed', 'booking_completed', 'Your service on ' || v_when || ' is completed. Thank you!')
    ) as t(status, type, msg)
    where t.status = new.status;

    if new.status = 'confirmed' then
      insert into public.notifications (user_id, appointment_id, type, message)
      values (v_employee_user, new.id, 'booking_assigned', 'New confirmed appointment on ' || v_when || '.');
    elsif new.status = 'cancelled' then
      insert into public.notifications (user_id, appointment_id, type, message)
      values (v_employee_user, new.id, 'booking_cancelled', 'The appointment on ' || v_when || ' was cancelled.');
    end if;
  elsif new.start_at <> old.start_at then
    insert into public.notifications (user_id, appointment_id, type, message)
    values (new.customer_id, new.id, 'booking_rescheduled', 'Your booking was moved to ' || v_when || '.'),
           (v_employee_user, new.id, 'booking_rescheduled', 'An appointment was moved to ' || v_when || '.');
  end if;
  return new;
end;
$$;

create trigger appointments_notify after insert or update on public.appointments
  for each row execute function public.notify_appointment_change();

-- 3.7 PAYMENTS stay consistent with the appointment.
create or replace function public.validate_payment_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_status text;
begin
  select status into v_status from public.appointments where id = new.appointment_id;

  if new.status = 'paid' and old.status <> 'paid' then
    if v_status not in ('confirmed', 'in_progress', 'completed') then
      raise exception 'Only confirmed, in-progress or completed bookings can be paid';
    end if;
    new.paid_at := coalesce(new.paid_at, now());
    new.recorded_by := coalesce(auth.uid(), new.recorded_by);
    new.receipt_no := coalesce(new.receipt_no, 'TT-' || to_char(now() at time zone 'Asia/Manila', 'YYYYMMDD') || '-' || lpad(new.id::text, 5, '0'));
  elsif new.status = 'refunded' and old.status <> 'paid' and old.status <> 'refunded' then
    raise exception 'Only a paid payment can be refunded';
  elsif new.status = 'unpaid' and old.status <> 'unpaid' then
    raise exception 'A paid or refunded payment cannot go back to unpaid';
  end if;
  return new;
end;
$$;

create trigger payments_validate before update on public.payments
  for each row execute function public.validate_payment_change();

-- 3.8 COMMISSION payout: stamp who paid it and when
create or replace function public.stamp_commission_payout()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'paid' and old.status <> 'paid' then
    new.paid_at := coalesce(new.paid_at, now());
    new.paid_by := coalesce(auth.uid(), new.paid_by);
  elsif new.status = 'pending' and old.status = 'paid' then
    raise exception 'A paid commission cannot go back to pending';
  end if;
  return new;
end;
$$;

create trigger commissions_payout before update on public.commissions
  for each row execute function public.stamp_commission_payout();

-- 3.9 SCHEDULE REQUESTS: notify admins on new request; on approval of time off, block the time.
create or replace function public.handle_schedule_request()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_name text;
begin
  select p.full_name into v_name from public.employees e join public.profiles p on p.id = e.profile_id where e.id = new.employee_id;

  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, type, message)
    select p.id, 'schedule_request', v_name || ' submitted a ' || replace(new.request_type, '_', ' ') || ' request.'
    from public.profiles p where p.role = 'admin' and p.is_active;
  elsif new.status <> old.status and new.status in ('approved', 'rejected') then
    new.reviewed_at := now();
    new.reviewed_by := coalesce(auth.uid(), new.reviewed_by);
    if new.status = 'approved' and new.request_type = 'time_off' then
      insert into public.schedule_blocks (employee_id, start_at, end_at, reason, created_by)
      values (new.employee_id, new.start_at, new.end_at, 'Approved time off: ' || new.reason, auth.uid());
    end if;
    insert into public.notifications (user_id, type, message)
    select e.profile_id, 'schedule_request', 'Your ' || replace(new.request_type, '_', ' ') || ' request was ' || new.status || '.'
    from public.employees e where e.id = new.employee_id;
  end if;
  return new;
end;
$$;

create trigger schedule_requests_insert after insert on public.schedule_requests
  for each row execute function public.handle_schedule_request();
create trigger schedule_requests_review before update on public.schedule_requests
  for each row execute function public.handle_schedule_request();


-- 3.10 DELETE rule: only cancelled/rejected bookings, and never ones with money records.
create or replace function public.prepare_appointment_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status not in ('cancelled', 'rejected') then
    raise exception 'Only cancelled or rejected appointments can be deleted';
  end if;
  if exists (select 1 from public.payments where appointment_id = old.id and status <> 'unpaid') then
    raise exception 'This appointment has a payment record (paid or refunded) and must be kept';
  end if;
  delete from public.payments where appointment_id = old.id and status = 'unpaid';
  return old;
end;
$$;

create trigger appointments_before_delete before delete on public.appointments
  for each row execute function public.prepare_appointment_delete();


-- 3.11 Email verification status. When Supabase Auth confirms an email (signup link
-- or email-change link), copy the confirmed time and the current email into profiles,
-- so the app can show "Verified" without reading auth.users.
create or replace function public.sync_profile_from_auth()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.profiles
     set email = new.email,
         email_verified_at = new.email_confirmed_at
   where id = new.id
     and (email is distinct from new.email or email_verified_at is distinct from new.email_confirmed_at);
  return new;
end;
$$;

-- name sorts after on_auth_user_created, so the profile row already exists on insert
create trigger on_auth_user_synced
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.sync_profile_from_auth();

-- 3.12 Welcome-back promo (instructor suggestion): 30 days after a customer's last completed
-- visit (and no booking since), pg_cron creates a one-time discount; create_booking applies it
-- automatically; the send-promo-emails Edge Function emails it.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.customer_promos (
  id                    bigint generated always as identity primary key,
  customer_id           uuid not null references public.profiles (id) on delete cascade,
  source_appointment_id bigint unique references public.appointments (id) on delete set null,  -- the visit that triggered it; unique = one promo per visit
  code                  text not null unique,
  discount_percent      numeric(5, 2) not null check (discount_percent between 1 and 100),
  issued_at             timestamptz not null default now(),
  expires_at            timestamptz not null,
  used_appointment_id   bigint references public.appointments (id) on delete set null,
  email_sent_at         timestamptz,
  unsubscribe_token     uuid not null default gen_random_uuid() unique,
  check (expires_at > issued_at)
);
create index customer_promos_customer_idx on public.customer_promos (customer_id);

alter table public.customer_promos enable row level security;
create policy "customer_promos: read own or admin reads all" on public.customer_promos
  for select to authenticated using (customer_id = auth.uid() or public.is_admin());
grant select on public.customer_promos to authenticated;
grant all on public.customer_promos to service_role;
grant usage, select on all sequences in schema public to authenticated;
grant all on all sequences in schema public to service_role;

-- Create the promos. Runs daily (pg_cron). Only customers whose LAST completed visit ended 30+ days
-- ago and who have not booked anything since, who are verified, active and not opted out.
create or replace function public.issue_winback_promos()
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_pct numeric;
  v_days int;
  v_n int := 0;
  v_expires timestamptz;
begin
  select winback_discount_percent, winback_valid_days into v_pct, v_days from public.shop_settings where id = 1;
  if v_pct is null then v_pct := 10; v_days := 14; end if;

  for r in
    select l.customer_id, l.id as appt_id
    from (
      select distinct on (a.customer_id) a.customer_id, a.id, a.end_at
      from public.appointments a
      where a.status = 'completed'
      order by a.customer_id, a.end_at desc
    ) l
    join public.profiles p on p.id = l.customer_id
    where l.end_at <= now() - interval '30 days'
      and p.role = 'customer' and p.is_active and not p.marketing_opt_out and p.email_verified_at is not null
      and not exists (select 1 from public.appointments b
                      where b.customer_id = l.customer_id and b.start_at > l.end_at and b.status not in ('cancelled', 'rejected'))
      and not exists (select 1 from public.customer_promos cp where cp.source_appointment_id = l.id)
      and not exists (select 1 from public.customer_promos cp
                      where cp.customer_id = l.customer_id and cp.used_appointment_id is null and cp.expires_at > now())
  loop
    v_expires := now() + make_interval(days => v_days);
    insert into public.customer_promos (customer_id, source_appointment_id, code, discount_percent, expires_at)
    values (r.customer_id, r.appt_id, 'COMEBACK-' || upper(substr(md5(random()::text || r.appt_id::text), 1, 6)), v_pct, v_expires);

    insert into public.notifications (user_id, type, message)
    values (r.customer_id, 'reminder',
      'It has been a month since your last visit. Book again and enjoy ' || trim(trailing '.' from trim(trailing '0' from v_pct::text)) ||
      '% off, applied automatically. Valid until ' || to_char(v_expires at time zone 'Asia/Manila', 'Mon DD, YYYY') || '.');
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;
revoke execute on function public.issue_winback_promos() from public, anon, authenticated;

-- A cancelled or rejected booking gives its unexpired promo back
create or replace function public.release_promo_on_cancel()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('cancelled', 'rejected') and old.status not in ('cancelled', 'rejected') then
    update public.customer_promos set used_appointment_id = null
    where used_appointment_id = new.id and expires_at > now();
  end if;
  return new;
end;
$$;
create trigger appointments_release_promo after update of status on public.appointments
  for each row execute function public.release_promo_on_cancel();
revoke execute on function public.release_promo_on_cancel() from public, anon, authenticated;

-- Unsubscribe link in the email (works without logging in; the token is a secret random id)
create or replace function public.unsubscribe_marketing(p_token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_customer uuid;
begin
  select customer_id into v_customer from public.customer_promos where unsubscribe_token = p_token;
  if v_customer is null then return false; end if;
  update public.profiles set marketing_opt_out = true where id = v_customer;
  return true;
end;
$$;
revoke execute on function public.unsubscribe_marketing(uuid) from public;
grant execute on function public.unsubscribe_marketing(uuid) to anon, authenticated;

-- Daily jobs (Asia/Manila 9:00 AM = 01:00 UTC): create promos, then email the new ones.
select cron.schedule('trimtrack-winback-issue', '0 1 * * *', $cron$select public.issue_winback_promos()$cron$);
select cron.schedule('trimtrack-winback-email', '5 1 * * *', $cron$select net.http_post(
  url := 'https://<your-project-ref>.supabase.co/functions/v1/send-promo-emails',
  headers := '{"Content-Type": "application/json"}'::jsonb,
  body := '{}'::jsonb)$cron$);

-- =====================================================================
-- 4. BOOKING FUNCTIONS (called from React with supabase.rpc(...))
-- =====================================================================

-- 4.1 Is [start, end) inside the shop hours, the employee's hours, outside the
--     break and blocks, and not overlapping another active booking?
create or replace function public.is_slot_bookable(
  p_employee_id bigint, p_start timestamptz, p_end timestamptz, p_ignore_appointment bigint default null)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  s        public.shop_settings;
  v_local_start timestamp := p_start at time zone 'Asia/Manila';
  v_local_end   timestamp := p_end at time zone 'Asia/Manila';
  v_sched  public.employee_schedules;
begin
  select * into s from public.shop_settings where id = 1;
  if v_local_start::date <> (v_local_end - interval '1 second')::date then
    return false;                                   -- must finish the same day
  end if;

  select * into v_sched from public.employee_schedules
  where employee_id = p_employee_id and day_of_week = extract(dow from v_local_start)::int;
  if not found then
    return false;                                   -- employee does not work that day
  end if;

  if v_local_start::time < greatest(s.opening_time, v_sched.start_time)
     or v_local_end::time > least(s.closing_time, v_sched.end_time) then
    return false;                                   -- outside working hours
  end if;

  if s.break_start is not null
     and v_local_start::time < s.break_end and v_local_end::time > s.break_start then
    return false;                                   -- overlaps the lunch break
  end if;

  if exists (select 1 from public.schedule_blocks b
             where (b.employee_id = p_employee_id or b.employee_id is null)
               and tstzrange(b.start_at, b.end_at) && tstzrange(p_start, p_end)) then
    return false;                                   -- blocked (holiday, time off)
  end if;

  if exists (select 1 from public.appointments a
             where a.employee_id = p_employee_id
               and a.status in ('pending', 'confirmed', 'in_progress')
               and a.id is distinct from p_ignore_appointment
               and tstzrange(a.start_at, a.end_at) && tstzrange(p_start, p_end)) then
    return false;                                   -- already booked
  end if;

  return true;
end;
$$;

-- 4.2 Every slot of a day for one employee, with OPEN/FULL flag.
-- Customers can't read other people's appointments (RLS), so this function
-- answers "is it free?" without revealing whose booking it is.
create or replace function public.get_available_slots(p_employee_id bigint, p_date date, p_duration int)
returns table (slot_start timestamptz, is_available boolean)
language plpgsql stable security definer set search_path = public as $$
declare
  s public.shop_settings;
  v_sched public.employee_schedules;
  v_t timestamp;
  v_last timestamp;
begin
  if p_duration is null or p_duration <= 0 then
    raise exception 'Duration must be greater than 0';
  end if;
  select * into s from public.shop_settings where id = 1;
  select * into v_sched from public.employee_schedules
  where employee_id = p_employee_id and day_of_week = extract(dow from p_date)::int;
  if not found then
    return;
  end if;

  v_t    := p_date + greatest(s.opening_time, v_sched.start_time);
  v_last := p_date + least(s.closing_time, v_sched.end_time) - make_interval(mins => p_duration);

  while v_t <= v_last loop
    slot_start   := v_t at time zone 'Asia/Manila';
    is_available := slot_start > now()
                    and public.is_slot_bookable(p_employee_id, slot_start, slot_start + make_interval(mins => p_duration));
    -- hide slots that start inside the break entirely
    if s.break_start is null or not (v_t::time >= s.break_start and v_t::time < s.break_end) then
      return next;
    end if;
    v_t := v_t + make_interval(mins => s.slot_interval_minutes);
  end loop;
end;
$$;

-- 4.3 create_booking: validates everything and saves appointment + services + unpaid payment
--     in ONE transaction (all succeed or all fail).
create or replace function public.create_booking(
  p_employee_id bigint,
  p_start_at timestamptz,
  p_service_ids bigint[],
  p_hairstyle_id bigint default null,
  p_hair_length text default null,
  p_notes text default null,
  p_reference_image_path text default null,
  p_hair_color_id bigint default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_service_count int;
  v_duration int;
  v_total numeric(10, 2);
  v_end timestamptz;
  v_id bigint;
  v_subtotal numeric(10, 2);
  v_discount numeric(10, 2) := 0;
  v_promo public.customer_promos%rowtype;
begin
  if v_uid is null or public.current_role_name() is distinct from 'customer' then
    raise exception 'Only active customer accounts can book';
  end if;
  if p_service_ids is null or cardinality(p_service_ids) = 0 then
    raise exception 'Choose at least one service';
  end if;
  if p_start_at <= now() then
    raise exception 'Choose a time in the future';
  end if;

  -- all services must exist and be ACTIVE (inactive services cannot be booked)
  select count(*) into v_service_count
  from public.services where id = any (p_service_ids) and is_active;
  if v_service_count <> cardinality(array(select distinct unnest(p_service_ids))) then
    raise exception 'One or more selected services are not available';
  end if;

  -- the employee must be active and able to perform EVERY selected service
  if not exists (select 1 from public.employees where id = p_employee_id and is_active) then
    raise exception 'This stylist is not available';
  end if;
  if (select count(*) from public.employee_services
      where employee_id = p_employee_id and service_id = any (p_service_ids)) <> v_service_count then
    raise exception 'This stylist does not offer all selected services';
  end if;

  -- the hairstyle (optional) must be active and linked to one of the services
  if p_hairstyle_id is not null and not exists (
      select 1 from public.hairstyles h join public.hairstyle_services hs on hs.hairstyle_id = h.id
      where h.id = p_hairstyle_id and h.is_active and hs.service_id = any (p_service_ids)) then
    raise exception 'The selected hairstyle does not match the selected services';
  end if;

  -- the hair color (optional) must be active, and only for services that do coloring
  if p_hair_color_id is not null then
    if not exists (select 1 from public.hair_colors where id = p_hair_color_id and is_active) then
      raise exception 'The selected hair color is not available';
    end if;
    if not exists (select 1 from public.services where id = any (p_service_ids) and is_coloring_service) then
      raise exception 'A hair color can only be chosen with a hair coloring service';
    end if;
  end if;

  select sum(duration_minutes) into v_duration from public.services where id = any (p_service_ids);
  v_end := p_start_at + make_interval(mins => v_duration);

  if not public.is_slot_bookable(p_employee_id, p_start_at, v_end) then
    raise exception 'That time slot is no longer available. Please choose another time.';
  end if;

  -- price before discount: hair-length price if the service has one, otherwise the normal price
  select sum(coalesce(lp.price, s.price)) into v_subtotal
  from public.services s
  left join public.service_length_prices lp on lp.service_id = s.id and lp.hair_length = p_hair_length
  where s.id = any (p_service_ids);

  -- welcome-back promo: the customer's oldest unused, unexpired promo is applied automatically
  select * into v_promo from public.customer_promos
  where customer_id = v_uid and used_appointment_id is null and expires_at > now()
  order by expires_at limit 1 for update;
  if found then
    v_discount := round(v_subtotal * v_promo.discount_percent / 100, 2);
  end if;

  insert into public.appointments (customer_id, employee_id, hairstyle_id, hair_color_id, start_at, end_at, hair_length, notes, reference_image_path, discount_amount)
  values (v_uid, p_employee_id, p_hairstyle_id, p_hair_color_id, p_start_at, v_end, p_hair_length, nullif(trim(p_notes), ''), p_reference_image_path, v_discount)
  returning id into v_id;

  if v_promo.id is not null then
    update public.customer_promos set used_appointment_id = v_id where id = v_promo.id;
  end if;

  -- price at booking: the hair-length price if the service has one, otherwise the normal price
  insert into public.appointment_services (appointment_id, service_id, price_at_booking, duration_at_booking)
  select v_id, s.id, coalesce(lp.price, s.price), s.duration_minutes
  from public.services s
  left join public.service_length_prices lp on lp.service_id = s.id and lp.hair_length = p_hair_length
  where s.id = any (p_service_ids);

  select sum(price_at_booking) - v_discount into v_total from public.appointment_services where appointment_id = v_id;
  insert into public.payments (appointment_id, amount) values (v_id, v_total);

  return v_id;
exception
  when exclusion_violation then
    raise exception 'That time slot was just taken. Please choose another time.';
end;
$$;


-- =====================================================================
-- 5. VIEWS
-- =====================================================================

-- 5.1 Public stylist list for the home page and booking (safe columns only, no email/phone).
create or replace view public.v_public_stylists as
select e.id, p.full_name, coalesce(e.photo_url, p.avatar_url) as photo_url, e.specialty, e.years_experience, e.bio,
       coalesce(array_agg(es.service_id) filter (where es.service_id is not null), '{}') as service_ids,
       (select round(avg(r.rating), 1) from public.reviews r join public.appointments a on a.id = r.appointment_id
        where a.employee_id = e.id) as avg_rating
from public.employees e
join public.profiles p on p.id = e.profile_id
left join public.employee_services es on es.employee_id = e.id
where e.is_active and p.is_active
group by e.id, p.full_name, p.avatar_url;

-- 5.2 Appointment details with names, totals and payment status.
-- Runs as owner (to show stylist/customer names), so it filters rows itself
-- with the SAME rules as RLS: admin sees all, customer own, employee assigned.
create or replace view public.v_appointment_details as
select a.id, a.start_at, a.end_at, a.status, a.status_reason, a.created_at, a.notes, a.hair_length,
       a.reference_image_path,
       a.customer_id, c.full_name as customer_name, c.email as customer_email, c.contact_number as customer_contact,
       a.employee_id, ep.full_name as employee_name,
       a.hairstyle_id, h.name as hairstyle_name, h.image_url as hairstyle_image,
       string_agg(s.name, ', ' order by s.name) as service_names,
       sum(aps.price_at_booking) as total_amount,
       sum(aps.duration_at_booking)::int as total_minutes,
       pay.id as payment_id, pay.status as payment_status, pay.method as payment_method, pay.paid_at, pay.receipt_no,
       (select r.rating from public.reviews r where r.appointment_id = a.id) as rating,
       a.hair_color_id, hc.name as hair_color_name, hc.hex_code as hair_color_hex,
       a.discount_amount  -- added last (views can only grow at the end)
from public.appointments a
join public.profiles c on c.id = a.customer_id
join public.employees e on e.id = a.employee_id
join public.profiles ep on ep.id = e.profile_id
left join public.hairstyles h on h.id = a.hairstyle_id
left join public.hair_colors hc on hc.id = a.hair_color_id
join public.appointment_services aps on aps.appointment_id = a.id
join public.services s on s.id = aps.service_id
left join public.payments pay on pay.appointment_id = a.id
where public.is_admin() or a.customer_id = auth.uid() or a.employee_id = public.current_employee_id()
group by a.id, a.discount_amount, c.full_name, c.email, c.contact_number, ep.full_name, h.name, h.image_url, hc.name, hc.hex_code,
         pay.id, pay.status, pay.method, pay.paid_at, pay.receipt_no;

-- 5.3 Commission with its DERIVED amount (total of services x rate).
-- Example: P200 service x 40% = P80 to the employee, P120 to the shop.
create or replace view public.v_commission_details with (security_invoker = true) as
select cm.id, cm.appointment_id, cm.employee_id, p.full_name as employee_name, cm.rate_applied, cm.status,
       cm.created_at, cm.paid_at, a.start_at,
       sum(aps.price_at_booking) as service_total,
       round(sum(aps.price_at_booking) * cm.rate_applied / 100, 2) as commission_amount,
       sum(aps.price_at_booking) - round(sum(aps.price_at_booking) * cm.rate_applied / 100, 2) as shop_share
from public.commissions cm
join public.appointments a on a.id = cm.appointment_id
join public.appointment_services aps on aps.appointment_id = cm.appointment_id
join public.employees e on e.id = cm.employee_id
join public.profiles p on p.id = e.profile_id
group by cm.id, p.full_name, a.start_at;

-- 5.4 Admin dashboard KPI cards (one row). Revenue = COMPLETED and PAID only.
create or replace view public.v_admin_dashboard_summary with (security_invoker = true) as
select
  (select count(*) from public.profiles where role = 'customer') as total_customers,
  (select count(*) from public.appointments
     where (start_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date
       and status not in ('cancelled', 'rejected')) as todays_appointments,
  (select coalesce(sum(p.amount), 0) from public.payments p join public.appointments a on a.id = p.appointment_id
     where p.status = 'paid' and a.status = 'completed') as total_revenue,
  (select count(*) from public.appointments where status = 'pending') as pending_appointments,
  (select count(*) from public.employees where is_active) as active_employees,
  (select coalesce(sum(commission_amount), 0) from public.v_commission_details) as total_commissions,
  (select count(*) from public.appointments) as total_appointments,
  (select count(*) from public.appointments where status = 'confirmed') as confirmed_appointments,
  (select count(*) from public.appointments where status = 'completed') as completed_appointments;

-- 5.5 Daily revenue (completed + paid), used by the revenue chart and sales reports
create or replace view public.v_daily_revenue with (security_invoker = true) as
select (p.paid_at at time zone 'Asia/Manila')::date as day,
       sum(p.amount) as revenue,
       count(*) as paid_appointments
from public.payments p
join public.appointments a on a.id = p.appointment_id
where p.status = 'paid' and a.status = 'completed'
group by 1;

-- 5.6 One row per booked service (service popularity, appointment overview)
create or replace view public.v_service_bookings with (security_invoker = true) as
select a.id as appointment_id, (a.start_at at time zone 'Asia/Manila')::date as day, a.status,
       s.id as service_id, s.name as service_name, sc.name as category_name, aps.price_at_booking
from public.appointment_services aps
join public.appointments a on a.id = aps.appointment_id
join public.services s on s.id = aps.service_id
join public.service_categories sc on sc.id = s.category_id;

-- 5.7 Employee performance
create or replace view public.v_employee_performance with (security_invoker = true) as
select e.id as employee_id, p.full_name, e.is_active, e.commission_rate,
       count(a.id) as total_appointments,
       count(a.id) filter (where a.status = 'completed') as completed_services,
       count(a.id) filter (where a.status in ('pending', 'confirmed', 'in_progress')) as upcoming
from public.employees e
join public.profiles p on p.id = e.profile_id
left join public.appointments a on a.employee_id = e.id
group by e.id, p.full_name;


-- =====================================================================
-- 6. ROW LEVEL SECURITY - enabled on EVERY application table
-- =====================================================================
alter table public.profiles              enable row level security;
alter table public.employees             enable row level security;
alter table public.service_categories    enable row level security;
alter table public.services              enable row level security;
alter table public.service_length_prices enable row level security;
alter table public.employee_services     enable row level security;
alter table public.hairstyle_categories  enable row level security;
alter table public.hair_colors           enable row level security;
alter table public.hairstyles            enable row level security;
alter table public.hairstyle_services    enable row level security;
alter table public.appointments          enable row level security;
alter table public.appointment_services  enable row level security;
alter table public.payments              enable row level security;
alter table public.commissions           enable row level security;
alter table public.employee_schedules    enable row level security;
alter table public.schedule_blocks       enable row level security;
alter table public.schedule_requests     enable row level security;
alter table public.notifications         enable row level security;
alter table public.shop_settings         enable row level security;
alter table public.reviews               enable row level security;

-- ---------- profiles ----------
create policy "profiles: read own or admin reads all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles: employees read their customers' profiles" on public.profiles
  for select to authenticated using (exists (
    select 1 from public.appointments a where a.customer_id = profiles.id and a.employee_id = public.current_employee_id()));
create policy "profiles: update own or admin" on public.profiles
  for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy "profiles: admin insert" on public.profiles
  for insert to authenticated with check (public.is_admin());
create policy "profiles: admin delete" on public.profiles
  for delete to authenticated using (public.is_admin());

-- ---------- catalog tables: everyone can READ, only admins WRITE ----------
-- (service_categories, services, service_length_prices, hairstyle_categories,
--  hairstyles, hairstyle_services, employee_services, shop_settings)
create policy "service_categories: public read" on public.service_categories for select to anon, authenticated using (true);
create policy "service_categories: admin insert" on public.service_categories for insert to authenticated with check (public.is_admin());
create policy "service_categories: admin update" on public.service_categories for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "service_categories: admin delete" on public.service_categories for delete to authenticated using (public.is_admin());

create policy "services: public reads active, admin reads all" on public.services for select to anon, authenticated using (is_active or public.is_admin());
create policy "services: admin insert" on public.services for insert to authenticated with check (public.is_admin());
create policy "services: admin update" on public.services for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "services: admin delete" on public.services for delete to authenticated using (public.is_admin());

create policy "service_length_prices: public read" on public.service_length_prices for select to anon, authenticated using (true);
create policy "service_length_prices: admin insert" on public.service_length_prices for insert to authenticated with check (public.is_admin());
create policy "service_length_prices: admin update" on public.service_length_prices for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "service_length_prices: admin delete" on public.service_length_prices for delete to authenticated using (public.is_admin());

create policy "hairstyle_categories: public read" on public.hairstyle_categories for select to anon, authenticated using (true);
create policy "hairstyle_categories: admin insert" on public.hairstyle_categories for insert to authenticated with check (public.is_admin());
create policy "hairstyle_categories: admin update" on public.hairstyle_categories for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "hairstyle_categories: admin delete" on public.hairstyle_categories for delete to authenticated using (public.is_admin());

create policy "hairstyles: public reads active, admin reads all" on public.hairstyles for select to anon, authenticated using (is_active or public.is_admin());
create policy "hairstyles: admin insert" on public.hairstyles for insert to authenticated with check (public.is_admin());
create policy "hairstyles: admin update" on public.hairstyles for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "hairstyles: admin delete" on public.hairstyles for delete to authenticated using (public.is_admin());

create policy "hair_colors: public reads active, admin reads all" on public.hair_colors for select to anon, authenticated using (is_active or public.is_admin());
create policy "hair_colors: admin insert" on public.hair_colors for insert to authenticated with check (public.is_admin());
create policy "hair_colors: admin update" on public.hair_colors for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "hair_colors: admin delete" on public.hair_colors for delete to authenticated using (public.is_admin());

create policy "hairstyle_services: public read" on public.hairstyle_services for select to anon, authenticated using (true);
create policy "hairstyle_services: admin insert" on public.hairstyle_services for insert to authenticated with check (public.is_admin());
create policy "hairstyle_services: admin update" on public.hairstyle_services for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "hairstyle_services: admin delete" on public.hairstyle_services for delete to authenticated using (public.is_admin());

create policy "employee_services: public read" on public.employee_services for select to anon, authenticated using (true);
create policy "employee_services: admin insert" on public.employee_services for insert to authenticated with check (public.is_admin());
create policy "employee_services: admin update" on public.employee_services for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "employee_services: admin delete" on public.employee_services for delete to authenticated using (public.is_admin());

create policy "shop_settings: public read" on public.shop_settings for select to anon, authenticated using (true);
create policy "shop_settings: admin insert" on public.shop_settings for insert to authenticated with check (public.is_admin());
create policy "shop_settings: admin update" on public.shop_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "shop_settings: admin delete" on public.shop_settings for delete to authenticated using (public.is_admin());

-- ---------- employees ----------
create policy "employees: read own row or admin" on public.employees
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());
create policy "employees: admin insert" on public.employees
  for insert to authenticated with check (public.is_admin());
create policy "employees: admin update" on public.employees
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "employees: admin delete" on public.employees
  for delete to authenticated using (public.is_admin());

-- ---------- appointments ----------
-- customers see their own, employees see assigned, admins see all
create policy "appointments: owner, assigned employee or admin can read" on public.appointments
  for select to authenticated
  using (customer_id = auth.uid() or employee_id = public.current_employee_id() or public.is_admin());
-- customers create bookings ONLY through create_booking(); admins may insert directly
create policy "appointments: admin insert" on public.appointments
  for insert to authenticated with check (public.is_admin());
-- updates are further limited by the validate_appointment_change trigger
create policy "appointments: owner, assigned employee or admin can update" on public.appointments
  for update to authenticated
  using (customer_id = auth.uid() or employee_id = public.current_employee_id() or public.is_admin())
  with check (customer_id = auth.uid() or employee_id = public.current_employee_id() or public.is_admin());
create policy "appointments: admin delete" on public.appointments
  for delete to authenticated using (public.is_admin());

-- ---------- appointment_services (visible when the parent appointment is visible) ----------
create policy "appointment_services: read with parent appointment" on public.appointment_services
  for select to authenticated using (exists (select 1 from public.appointments a where a.id = appointment_id));
create policy "appointment_services: admin insert" on public.appointment_services
  for insert to authenticated with check (public.is_admin());
create policy "appointment_services: admin update" on public.appointment_services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "appointment_services: admin delete" on public.appointment_services
  for delete to authenticated using (public.is_admin());

-- ---------- payments ----------
create policy "payments: customer reads own, admin reads all" on public.payments
  for select to authenticated using (public.is_admin() or exists (
    select 1 from public.appointments a where a.id = appointment_id and a.customer_id = auth.uid()));
create policy "payments: admin insert" on public.payments
  for insert to authenticated with check (public.is_admin());
create policy "payments: admin update" on public.payments
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "payments: admin delete" on public.payments
  for delete to authenticated using (public.is_admin());

-- ---------- commissions ----------
create policy "commissions: employee reads own, admin reads all" on public.commissions
  for select to authenticated using (employee_id = public.current_employee_id() or public.is_admin());
create policy "commissions: admin insert" on public.commissions
  for insert to authenticated with check (public.is_admin());
create policy "commissions: admin update" on public.commissions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "commissions: admin delete" on public.commissions
  for delete to authenticated using (public.is_admin());

-- ---------- employee_schedules ----------
create policy "employee_schedules: employee reads own, admin reads all" on public.employee_schedules
  for select to authenticated using (employee_id = public.current_employee_id() or public.is_admin());
create policy "employee_schedules: admin insert" on public.employee_schedules
  for insert to authenticated with check (public.is_admin());
create policy "employee_schedules: admin update" on public.employee_schedules
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "employee_schedules: admin delete" on public.employee_schedules
  for delete to authenticated using (public.is_admin());

-- ---------- schedule_blocks ----------
create policy "schedule_blocks: employee reads own or shop-wide, admin all" on public.schedule_blocks
  for select to authenticated using (employee_id is null or employee_id = public.current_employee_id() or public.is_admin());
create policy "schedule_blocks: admin insert" on public.schedule_blocks
  for insert to authenticated with check (public.is_admin());
create policy "schedule_blocks: admin update" on public.schedule_blocks
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "schedule_blocks: admin delete" on public.schedule_blocks
  for delete to authenticated using (public.is_admin());

-- ---------- schedule_requests ----------
create policy "schedule_requests: employee reads own, admin all" on public.schedule_requests
  for select to authenticated using (employee_id = public.current_employee_id() or public.is_admin());
create policy "schedule_requests: employee creates own pending request" on public.schedule_requests
  for insert to authenticated with check (employee_id = public.current_employee_id() and status = 'pending');
create policy "schedule_requests: admin reviews" on public.schedule_requests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "schedule_requests: employee deletes own pending, admin any" on public.schedule_requests
  for delete to authenticated using ((employee_id = public.current_employee_id() and status = 'pending') or public.is_admin());

-- ---------- notifications ----------
create policy "notifications: read own" on public.notifications
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "notifications: admin insert" on public.notifications
  for insert to authenticated with check (public.is_admin());
create policy "notifications: mark own as read" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications: delete own" on public.notifications
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- ---------- reviews ----------
create policy "reviews: public read" on public.reviews
  for select to anon, authenticated using (true);
create policy "reviews: customer reviews own completed appointment" on public.reviews
  for insert to authenticated with check (exists (
    select 1 from public.appointments a
    where a.id = appointment_id and a.customer_id = auth.uid() and a.status = 'completed'));
create policy "reviews: admin update" on public.reviews
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "reviews: admin delete" on public.reviews
  for delete to authenticated using (public.is_admin());


-- =====================================================================
-- 7. GRANTS (RLS decides WHICH rows; grants decide which tables are reachable)
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- anon (not logged in) may only read the public catalog
revoke all on all tables in schema public from anon;
grant select on public.service_categories, public.services, public.service_length_prices,
               public.hairstyle_categories, public.hairstyles, public.hairstyle_services, public.hair_colors,
               public.employee_services, public.shop_settings, public.reviews, public.v_public_stylists to anon;
grant usage, select on all sequences in schema public to authenticated;

-- The Edge Function (server side only) uses the service_role key. New Supabase projects no longer
-- grant table rights to service_role automatically, so give them explicitly.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

revoke execute on function public.create_booking(bigint, timestamptz, bigint[], bigint, text, text, text, bigint) from public, anon;
grant execute on function public.create_booking(bigint, timestamptz, bigint[], bigint, text, text, text, bigint) to authenticated;
grant execute on function public.get_available_slots(bigint, date, int) to anon, authenticated;
revoke execute on function public.is_slot_bookable(bigint, timestamptz, timestamptz, bigint) from public, anon, authenticated;

-- Trigger functions run automatically inside triggers; nobody needs to call them through the API.
revoke execute on function public.handle_new_user(), public.sync_profile_from_auth(), public.set_updated_at(),
  public.protect_profile_fields(), public.validate_appointment_change(), public.create_commission_on_complete(),
  public.notify_appointment_change(), public.prepare_appointment_delete(), public.validate_payment_change(),
  public.stamp_commission_payout(), public.handle_schedule_request()
  from public, anon, authenticated;


-- =====================================================================
-- 8. STORAGE (Supabase Storage buckets for images)
--   hairstyles : gallery photos            - public read, admin write
--   avatars    : stylist / user photos     - public read, owner or admin write  (path: <user id>/<file>)
--   references : customer haircut photos   - PRIVATE: owner, assigned employee, admin  (path: <user id>/<file>)
-- (Guarded so the rest of this file can also run on a plain PostgreSQL for testing.)
-- =====================================================================
do $storage$
begin
  if not exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    raise notice 'storage schema not found - skipping bucket setup';
    return;
  end if;

  insert into storage.buckets (id, name, public) values
    ('hairstyles', 'hairstyles', true), ('avatars', 'avatars', true), ('references', 'references', false)
  on conflict (id) do nothing;

  execute $p$create policy "hairstyles: admin upload" on storage.objects for insert to authenticated
    with check (bucket_id = 'hairstyles' and public.is_admin())$p$;
  execute $p$create policy "hairstyles: admin update" on storage.objects for update to authenticated
    using (bucket_id = 'hairstyles' and public.is_admin())$p$;
  execute $p$create policy "hairstyles: admin delete" on storage.objects for delete to authenticated
    using (bucket_id = 'hairstyles' and public.is_admin())$p$;

  execute $p$create policy "avatars: owner or admin upload" on storage.objects for insert to authenticated
    with check (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))$p$;
  execute $p$create policy "avatars: owner or admin update" on storage.objects for update to authenticated
    using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))$p$;
  execute $p$create policy "avatars: owner or admin delete" on storage.objects for delete to authenticated
    using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))$p$;

  execute $p$create policy "references: customer uploads to own folder" on storage.objects for insert to authenticated
    with check (bucket_id = 'references' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  execute $p$create policy "references: owner, assigned employee or admin can view" on storage.objects for select to authenticated
    using (bucket_id = 'references' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
      or exists (select 1 from public.appointments a
                 where a.reference_image_path = storage.objects.name
                   and a.employee_id = public.current_employee_id())))$p$;
  execute $p$create policy "references: owner deletes own" on storage.objects for delete to authenticated
    using (bucket_id = 'references' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
end
$storage$;
