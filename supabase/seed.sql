-- =====================================================================
-- TrimTrack seed data (MOCK data only - no real customer records)
-- Run AFTER schema.sql. Prices and durations come from the Figma design.
-- =====================================================================

insert into public.shop_settings (id, shop_name, address, contact_number, email, facebook_url, instagram_url,
  opening_time, closing_time, break_start, break_end, slot_interval_minutes, cancellation_cutoff_hours, default_commission_rate)
values (1, 'TrimTrack', 'Phase 10, Martinez, Brgy. Dahican, Mati City, Davao Oriental', '09171234567',
  'hello@trimtrack.example', 'https://facebook.com', 'https://instagram.com',
  '08:00', '22:00', '12:00', '13:00', 30, 2, 40)
on conflict (id) do nothing;

insert into public.service_categories (name, description, sort_order) values
  ('Men''s Barbershop', 'Boy''s menu: cuts, shaves and grooming', 1),
  ('Women''s Salon', 'Girl''s menu: cuts, color, treatments and nails', 2)
on conflict (name) do nothing;

insert into public.services (category_id, name, description, price, duration_minutes)
select c.id, v.name, v.description, v.price, v.minutes
from (values
  ('Men''s Barbershop', 'Haircut',          'Classic or modern cut, finished clean.',      150, 45),
  ('Men''s Barbershop', 'Shave',            'Hot towel and straight-razor shave.',          200, 30),
  ('Men''s Barbershop', 'Beard Trim',       'Shape, line up and tidy your beard.',          160, 20),
  ('Men''s Barbershop', 'Facial Treatment', 'Deep clean and refresh for your skin.',       1000, 60),
  ('Men''s Barbershop', 'Hair Color',       'Full color or highlights.',                   1000, 90),
  ('Women''s Salon',    'Haircut',          'Cut and style for any hair length.',           160, 60),
  ('Women''s Salon',    'Hair Treatment',   'Nourishing treatment for healthy hair.',       300, 50),
  ('Women''s Salon',    'Hair Perm',        'Long-lasting curls or waves.',                 350, 120),
  ('Women''s Salon',    'Hair Coloring',    'Full color, balayage or highlights.',         1000, 60),
  ('Women''s Salon',    'Manicure',         'Nail shaping, cuticle care and polish.',      1000, 40),
  ('Women''s Salon',    'Pedicure',         'Foot soak, nail care and polish.',            1200, 50),
  ('Women''s Salon',    'Blowout',          'Wash and blow-dry styling. Price by hair length.', 500, 40),
  ('Women''s Salon',    'Keratin Smoothing','Frizz-free, smooth and shiny hair.',           800, 120)
) as v(category, name, description, price, minutes)
join public.service_categories c on c.name = v.category
on conflict (category_id, name) do nothing;

-- Blowout is priced by hair length (sample prices - edit in Admin > Services)
insert into public.service_length_prices (service_id, hair_length, price)
select s.id, v.len, v.price
from public.services s join public.service_categories c on c.id = s.category_id,
     (values ('short', 500), ('medium', 650), ('long', 800)) as v(len, price)
where s.name = 'Blowout' and c.name = 'Women''s Salon'
on conflict do nothing;

insert into public.hairstyle_categories (name) values
  ('Fade'), ('Taper'), ('Classic'), ('Modern'), ('Undercut'), ('Bob Cut'), ('Layered')
on conflict (name) do nothing;

insert into public.hairstyles (category_id, name, description, image_url)
select hc.id, v.name, v.description, v.image
from (values
  ('Fade',     'Low Fade',    'Fade that starts just above the ears for a subtle finish.', '/hairstyles/low-fade.svg'),
  ('Fade',     'Mid Fade',    'Balanced fade starting at the temples.',                     '/hairstyles/mid-fade.svg'),
  ('Fade',     'High Fade',   'Bold fade high on the sides with a sharp contrast.',          '/hairstyles/high-fade.svg'),
  ('Taper',    'Classic Taper','Gradual taper at the neckline and sideburns.',               '/hairstyles/classic-taper.svg'),
  ('Classic',  'Buzz Cut',    'Short, even clipper cut all over.',                          '/hairstyles/buzz-cut.svg'),
  ('Classic',  'Crew Cut',    'Short sides with a little length on top.',                   '/hairstyles/crew-cut.svg'),
  ('Undercut', 'Two-Block',   'Korean-style undercut with longer hair on top.',             '/hairstyles/two-block.svg'),
  ('Modern',   'Wolf Cut',    'Shaggy layers mixing a mullet and a shag.',                  '/hairstyles/wolf-cut.svg'),
  ('Bob Cut',  'Classic Bob', 'Chin-length cut with clean lines.',                          '/hairstyles/classic-bob.svg'),
  ('Layered',  'Layered Cut', 'Soft layers that add movement and volume.',                  '/hairstyles/layered-cut.svg')
) as v(category, name, description, image)
join public.hairstyle_categories hc on hc.name = v.category
on conflict (category_id, name) do nothing;

-- Link hairstyles to the Haircut service of each menu
insert into public.hairstyle_services (hairstyle_id, service_id)
select h.id, s.id
from public.hairstyles h
join public.services s on s.name = 'Haircut'
join public.service_categories c on c.id = s.category_id
where (c.name = 'Men''s Barbershop' and h.name in ('Low Fade', 'Mid Fade', 'High Fade', 'Classic Taper', 'Buzz Cut', 'Crew Cut', 'Two-Block', 'Wolf Cut'))
   or (c.name = 'Women''s Salon'   and h.name in ('Wolf Cut', 'Classic Bob', 'Layered Cut'))
on conflict do nothing;
