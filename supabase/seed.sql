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

-- Photos: free Unsplash images (https://unsplash.com/license), loaded straight from Unsplash's CDN.
-- The illustrated SVGs in public/hairstyles/ are kept as an offline fallback.
insert into public.hairstyles (category_id, name, description, image_url)
select hc.id, v.name, v.description, v.image
from (values
  ('Fade',     'Low Fade',    'Fade that starts just above the ears for a subtle finish.', 'https://images.unsplash.com/photo-1630827020718-3433092696e7?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Fade',     'Mid Fade',    'Balanced fade starting at the temples.',                     'https://images.unsplash.com/photo-1628337868220-19208d39cbaf?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Fade',     'High Fade',   'Bold fade high on the sides with a sharp contrast.',          'https://images.unsplash.com/photo-1707302101481-ff5a7cdcc659?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Taper',    'Classic Taper','Gradual taper at the neckline and sideburns.',               'https://images.unsplash.com/photo-1562004760-aceed7bb0fe3?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Classic',  'Buzz Cut',    'Short, even clipper cut all over.',                          'https://images.unsplash.com/photo-1672155408799-024306d7856d?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Classic',  'Crew Cut',    'Short sides with a little length on top.',                   'https://images.unsplash.com/photo-1640301133543-41fe25ad6450?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Undercut', 'Two-Block',   'Korean-style undercut with longer hair on top.',             'https://images.unsplash.com/photo-1673118306590-0a82988ba2c3?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Modern',   'Wolf Cut',    'Shaggy layers mixing a mullet and a shag.',                  'https://images.unsplash.com/photo-1650144440423-87dfeb3eaf98?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Bob Cut',  'Classic Bob', 'Chin-length cut with clean lines.',                          'https://images.unsplash.com/photo-1608347183661-cbc3ecf769ce?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80'),
  ('Layered',  'Layered Cut', 'Soft layers that add movement and volume.',                  'https://images.unsplash.com/photo-1682450285233-1fb10d4a4616?w=600&h=600&fit=crop&crop=faces,top&auto=format&q=80')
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

-- Hair coloring services: the customer picks a hair color when booking these
update public.services set is_coloring_service = true where name in ('Hair Color', 'Hair Coloring');

-- Hair colors shown as swatches in booking step 2 (admin can add, hide or delete them)
insert into public.hair_colors (name, hex_code, sort_order) values
  ('Natural Black', '#1C1A1A', 1), ('Dark Brown', '#3B2A20', 2), ('Chestnut Brown', '#6B3E26', 3),
  ('Caramel', '#A0652D', 4), ('Honey Blonde', '#C99A55', 5), ('Platinum Blonde', '#E6DCC8', 6),
  ('Ash Gray', '#9C9C9C', 7), ('Burgundy', '#6D1F2F', 8), ('Copper Red', '#B4532A', 9),
  ('Pastel Pink', '#E7A6B8', 10), ('Ice Blue', '#A9C6DD', 11), ('Violet', '#6A4C93', 12)
on conflict (name) do nothing;
