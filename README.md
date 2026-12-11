# TrimTrack

TrimTrack is a web-based appointment and management system for a barbershop and salon in Mati City.
Customers book a service, a hairstyle and a stylist online. The admin manages the whole shop:
appointments, services, hairstyles, employees, customers, payments, commissions and reports.
Barbers and stylists see their own appointments, schedule and commission.

> Individual academic project by Reo. UI follows the original TrimTrack Figma design
> (dark background, orange `#F58A14`, cream `#F5ECE3`, Anton + Montserrat).

**Live site:** https://trimtrack-three.vercel.app

## Screenshots

Taken from the live site during testing (more in [`docs/screenshots`](docs/screenshots)).

| Hairstyle gallery | Booking: pick a style | Booking: pick a time |
|---|---|---|
| ![Gallery](docs/screenshots/home-hairstyle-gallery.jpg) | ![Style](docs/screenshots/booking-2-style.jpg) | ![Schedule](docs/screenshots/booking-4-schedule.jpg) |
| **Admin: employees** | **Employee dashboard** | **Login** |
| ![Employees](docs/screenshots/admin-employees.jpg) | ![Employee](docs/screenshots/employee-dashboard.jpg) | ![Login](docs/screenshots/login.jpg) |

Hairstyle and stylist photos are free images from [Unsplash](https://unsplash.com/license); replace the stylist photos with real staff photos from Admin → Employees.

## Tech stack

| Layer | Tool |
|---|---|
| Frontend | React 19 + Vite (JavaScript), React Router, react-hook-form |
| Styling | Tailwind CSS v4 (design tokens in `src/index.css`) |
| Charts | Recharts |
| Backend | Supabase: PostgreSQL, Auth, Storage, Row Level Security, one Edge Function |
| Hosting | Vercel (frontend), Supabase (database) |

## Features

**Customer:** register / login / forgot password, browse services (Boy's and Girl's menu), hairstyle gallery,
5-step booking (service → style + reference photo → stylist → date and time → review),
live time-slot availability, dashboard with status tabs, booking details, cancel (before the cut-off), history, rating,
profile, in-app notifications.

**Admin:** KPI dashboard and charts from the real database, appointment management (approve, reject with reason, start,
complete, reschedule, cancel, delete), calendar (day / week / month), blocked times and holidays, schedule requests,
services and categories, hairstyles and images, employees (create login, services, weekly schedule, commission rate,
deactivate), customers (activate / deactivate, history), payments (cash / GCash / card, receipts, refunds),
commission payouts, reports (sales, services, employees, commissions, appointments) with CSV export, shop settings.

**Employee (barber / stylist):** dashboard, assigned appointments only, customer request details and reference photo,
start / complete appointments, weekly schedule and blocked times, schedule or time-off requests, commission summary and history.

## How security works

* **Row Level Security** is enabled on every table. The database itself decides which rows each user may read or change:
  customers see only their own bookings, employees only appointments assigned to them and their own commissions,
  and the admin sees everything. Hiding a button in React is never the only protection.
* **Triggers** enforce the business rules: allowed status changes per role, no double booking (an `EXCLUDE` constraint),
  only active services can be booked, commissions created only when an appointment is completed,
  revenue counts only completed and paid appointments, and paid records cannot be deleted.
* The browser only has the **public anon key**. Creating employee logins needs the `service_role` key, so that happens in
  the `admin-users` **Edge Function** on Supabase's server, which first checks that the caller is an active admin.

### Email verification

* Customers register → Supabase Auth emails a verification link → the link opens `/auth/callback`, which shows
  "Email verified" (or "Link expired / invalid" with a form to get a new link) → the customer logs in.
* Supabase refuses to log in an unverified email; the login page then explains why and offers **Resend verification email**.
  `ProtectedRoute` also sends unverified customers to `/verify-email`.
* Customers can change their email from **My profile**; the change applies only after the link sent to the new address is clicked.
* Password reset links open `/reset-password`, which also handles expired and invalid links.
* `profiles.email_verified_at` is a read-only copy of `auth.users.email_confirmed_at`, written by the `on_auth_user_synced`
  trigger. Nobody can change it through the API (trigger `protect_profile_fields`), so the frontend can never mark an account verified.
* Admin and employee accounts are created by the admin through the Edge Function and are confirmed at creation.

### Welcome-back reminder and discount

Suggested by the instructor: about a month after a customer's last visit, remind them to come back with a discount.

* `pg_cron` runs `issue_winback_promos()` daily at 9:00 AM (Manila). For every verified, active customer whose **last completed
  appointment ended 30+ days ago**, with no booking since and who has not opted out, it creates a row in `customer_promos`
  (one per visit, so nobody gets the same promo twice) and an in-app notification.
* A second job calls the `send-promo-emails` Edge Function, which emails the offer through Resend (secret `RESEND_API_KEY`).
  The email has an unsubscribe link (`/unsubscribe?token=...`); customers can also switch reminders off in **My profile**.
* `create_booking` applies the customer's unused, unexpired promo automatically: the discount is stored in
  `appointments.discount_amount` and subtracted from `payments.amount`. Commission is still computed on the full service price.
* A cancelled or rejected booking gives its promo back (trigger `appointments_release_promo`). The admin sets the discount % and
  how many days it stays valid in **Settings**; the 30 days are fixed in the function.

## Project structure

```
src/
  components/   reusable UI (ui/), navigation (nav/), booking widgets (booking/), charts (charts/)
  context/      AuthContext (session + role), BookingContext (booking wizard state)
  layouts/      Public, Auth, Admin and Employee page frames
  pages/        public/, auth/, customer/, admin/, employee/, shared/
  routes/       ProtectedRoute (role-based page access)
  services/     every Supabase query, grouped by feature
  utils/        formatting, validation, CSV export, chart data helpers
supabase/
  schema.sql    tables, constraints, triggers, functions, views, RLS policies, storage buckets
  seed.sql      shop settings, service menu, hairstyles
  seed_demo_users.sql  optional demo accounts (fill in your own passwords)
  functions/admin-users/  Edge Function for creating / deactivating user logins
```

## Database (summary)

19 tables in Third Normal Form. Main entities: `profiles` (linked to Supabase Auth), `employees`, `services`,
`service_categories`, `hairstyles`, `appointments`, `payments`, `commissions`, `employee_schedules`,
`schedule_blocks`, `schedule_requests`, `notifications`, `reviews`, `shop_settings`.
Many-to-many links: `appointment_services`, `employee_services`, `hairstyle_services`.
Totals and commission amounts are not stored; they are calculated in views such as `v_appointment_details` and
`v_commission_details`, so they can never disagree with the booked prices.

## Setup (local)

1. Install Node.js 20 or newer, then run `npm install`.
2. Create a Supabase project. In the SQL Editor run `supabase/schema.sql`, then `supabase/seed.sql`.
   Optionally run `supabase/seed_demo_users.sql` after replacing every `CHANGE-ME` password.
3. Deploy the Edge Function: `supabase functions deploy admin-users`.
4. Copy `.env.example` to `.env.local` and fill in your project URL and **anon** key.
5. Run `npm run dev` and open http://localhost:5173.

Admin login is at `/admin/login`. Staff accounts are created by the admin from the Employees page.

## Deployment (Vercel)

1. Import the GitHub repository in Vercel (framework: Vite).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables.
3. In Supabase → Authentication → URL Configuration, set the **Site URL** to the Vercel domain and add
   `https://<your-domain>/**` (and `http://localhost:5173/**` for local work) to **Redirect URLs**.
   Without this, verification and password reset links fall back to the Site URL.
4. In Supabase → Authentication → Sign In / Providers → Email, keep **Confirm email** turned on.
   For real customers, add a custom SMTP provider under Authentication → Emails (the built-in sender is for testing only).

`vercel.json` rewrites every path to `index.html` so page refreshes work with React Router.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | start the development server |
| `npm run build` | production build into `dist/` |
| `npm run preview` | preview the production build |
| `npm run lint` | run oxlint |

## Notes

* Never commit `.env.local` or any `service_role` key. `.gitignore` already excludes them.
* Demo account passwords are not stored in this repository.
* AI assistance (Claude) was used during development; the student reviewed and is responsible for the code.
