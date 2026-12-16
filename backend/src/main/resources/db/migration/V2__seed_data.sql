-- Seed sample drivers, vehicles, rides, completed bookings, and reviews
-- Demo account password for seeded users: "PillionDemo123!" (BCrypt hash)

INSERT INTO users (id, uid, full_name, email, phone, password_hash, profile_picture, bio, role, average_rating, total_ratings, total_completed_rides)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'seed:arjun', 'Arjun Mehta', 'arjun.mehta@pillion.demo', '+1 (415) 555-0142', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '/src/assets/images/avatar_driver_arjun_1796629065470.jpg', 'Product engineer commuting between SF and Tahoe most weekends. Punctual departures and room for skis or carry-ons.', 'DRIVER', 4.9, 28, 34),
  ('11111111-1111-4111-8111-111111111102', 'seed:elena', 'Elena Vance', 'elena.vance@pillion.demo', '+1 (206) 555-0188', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '/src/assets/images/avatar_driver_elena_1796629065299.jpg', 'Pacific Northwest road tripper running weekly I-5 trips between Seattle, Olympia, and Portland.', 'DRIVER', 4.95, 41, 52),
  ('11111111-1111-4111-8111-111111111103', 'seed:marcus', 'Marcus Reid', 'marcus.reid@pillion.demo', '+1 (512) 555-0164', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '/src/assets/images/avatar_driver_marcus_1796629065788.jpg', 'Architect driving Texas triangle corridors every week. Smooth highway pace, cold AC, and great podcasts.', 'DRIVER', 4.8, 19, 24),
  ('11111111-1111-4111-8111-111111111104', 'seed:priya', 'Priya Nair', 'priya.nair@pillion.demo', '+1 (650) 555-0193', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', NULL, 'Frequent coastal traveller and weekend hiker sharing rides along Highway 1.', 'PASSENGER', 4.85, 7, 11)
ON CONFLICT (email) DO NOTHING;

INSERT INTO vehicles (id, owner_id, brand, model, registration_number, vehicle_type, color, total_seats)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Hyundai', 'Ioniq 5 AWD', 'CA-8PIL204', 'ELECTRIC', 'Cyber Gray', 5),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'Volvo', 'V60 Cross Country', 'WA-4TRK-219', 'CROSSOVER', 'Silver Dawn', 5),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111103', 'Toyota', 'RAV4 Hybrid', 'TX-7RD-8821', 'SUV', 'Midnight Blue', 5),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101', 'Subaru', 'Outback Touring', 'CA-9OBK411', 'CROSSOVER', 'Forest Green', 5)
ON CONFLICT (registration_number) DO NOTHING;

INSERT INTO rides (id, driver_id, vehicle_id, origin, destination, departure_date, departure_time, available_seats, total_offered_seats, price_per_seat, stops, description, preferences, status, distance_km, estimated_duration_min)
VALUES
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'San Francisco', 'Lake Tahoe', '2026-12-12', '07:30', 3, 3, 34, '["Sacramento","Truckee"]'::jsonb, 'Direct mountain drive up I-80 with one quick coffee stop in Sacramento. Plenty of trunk space for weekend bags.', '["No smoking","AC","Luggage space","Coffee stops ok"]'::jsonb, 'ACTIVE', 318, 225),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202', 'Seattle', 'Portland', '2026-12-13', '08:15', 3, 3, 24, '["Tacoma","Olympia"]'::jsonb, 'Morning express run down I-5. Pick up near Capitol Hill Light Rail and drop off at Union Station Portland.', '["No smoking","Quiet ride","Luggage space"]'::jsonb, 'ACTIVE', 280, 185),
  ('33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222203', 'Austin', 'San Antonio', '2026-12-14', '14:00', 2, 3, 18, '["San Marcos"]'::jsonb, 'Afternoon ride down I-35 with easy downtown pickup. Comfortable hybrid SUV.', '["AC","Music friendly","No smoking"]'::jsonb, 'ACTIVE', 129, 95),
  ('33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222204', 'San Francisco', 'Monterey', '2026-12-15', '09:00', 3, 3, 22, '["Half Moon Bay","Santa Cruz"]'::jsonb, 'Scenic coastal Highway 1 cruise to Monterey Bay. Ideal for weekend travelers.', '["No smoking","Coffee stops ok","Pets welcome"]'::jsonb, 'ACTIVE', 192, 145),
  ('33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202', 'Portland', 'Bend', '2026-12-16', '17:30', 2, 3, 28, '["Government Camp"]'::jsonb, 'Evening drive over Mt. Hood corridor to Bend. AWD wagon equipped for mountain roads.', '["No smoking","Luggage space","AC"]'::jsonb, 'ACTIVE', 262, 195),
  ('33333333-3333-4333-8333-333333333306', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222203', 'Austin', 'Dallas', '2026-12-17', '10:30', 3, 3, 29, '["Waco"]'::jsonb, 'Mid-morning ride up to Dallas Uptown with a short pit stop in Waco.', '["AC","No smoking","Music friendly"]'::jsonb, 'ACTIVE', 314, 195),
  ('33333333-3333-4333-8333-333333333307', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'San Francisco', 'Sacramento', '2026-12-01', '08:00', 0, 3, 19, '["Davis"]'::jsonb, 'Completed morning commuter express.', '["No smoking","AC"]'::jsonb, 'COMPLETED', 142, 105),
  ('33333333-3333-4333-8333-333333333308', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202', 'Seattle', 'Portland', '2026-12-02', '09:00', 0, 3, 24, '["Olympia"]'::jsonb, 'Completed I-5 corridor trip.', '["No smoking","Quiet ride"]'::jsonb, 'COMPLETED', 280, 185)
ON CONFLICT (id) DO NOTHING;

INSERT INTO bookings (id, ride_id, passenger_id, seats_requested, total_price, status, note)
VALUES
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333307', '11111111-1111-4111-8111-111111111104', 1, 19, 'ACCEPTED', 'One backpack, meeting at Ferry Building.'),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333308', '11111111-1111-4111-8111-111111111104', 1, 24, 'ACCEPTED', 'Excited for the smooth I-5 drive!')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reviews (id, booking_id, ride_id, reviewer_id, driver_id, rating, comment)
VALUES
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333307', '11111111-1111-4111-8111-111111111104', '11111111-1111-4111-8111-111111111101', 5, 'Super clean EV, right on schedule, and effortless communication from pickup to drop-off.'),
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333308', '11111111-1111-4111-8111-111111111104', '11111111-1111-4111-8111-111111111102', 5, 'Calm, steady driving down I-5 with great coffee recommendations in Olympia.')
ON CONFLICT (booking_id) DO NOTHING;
