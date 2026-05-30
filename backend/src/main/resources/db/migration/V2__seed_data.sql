-- Seed data for development (10 plants + admin + operators)
-- Password for all accounts: admin123

INSERT INTO users (id, username, password_hash, role, created_at) VALUES
('11111111-1111-1111-1111-111111111111', 'admin', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'NSO_ADMIN', now());

INSERT INTO power_plants (id, name, fuel_type, total_capacity_mw, committed_capacity_mw, avg_energy_cost_per_kwh, avg_bid_rate_per_kwh, registered_by, active) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Plant 1', 'COAL', 300.00, 0.00, 35.5000, 44.0000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Plant 2', 'DIESEL', 240.00, 0.00, 42.0000, 48.5000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'Plant 3', 'LNG', 350.00, 50.00, 28.0000, 38.0000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', 'Plant 4', 'HYDRO', 180.00, 180.00, 5.0000, 4.5000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', 'Plant 5', 'BESS', 100.00, 0.00, 15.0000, 25.0000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', 'Plant 6', 'HYDRO', 210.00, 0.00, 4.5000, 4.5000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7', 'Plant 7', 'NAPTHA', 200.00, 0.00, 38.0000, 45.0000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa8', 'Plant 8', 'FURNACE_OIL', 150.00, 0.00, 40.0000, 47.0000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa9', 'Plant 9', 'COAL', 280.00, 100.00, 33.0000, 42.0000, '11111111-1111-1111-1111-111111111111', true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10', 'Plant 10', 'LNG', 320.00, 0.00, 27.5000, 37.0000, '11111111-1111-1111-1111-111111111111', true);

INSERT INTO users (id, username, password_hash, role, plant_id, created_at) VALUES
('22222222-2222-2222-2222-222222222221', 'plant1', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', now()),
('22222222-2222-2222-2222-222222222222', 'plant2', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', now()),
('22222222-2222-2222-2222-222222222223', 'plant3', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', now()),
('22222222-2222-2222-2222-222222222224', 'plant4', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', now()),
('22222222-2222-2222-2222-222222222225', 'plant5', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', now()),
('22222222-2222-2222-2222-222222222226', 'plant6', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', now()),
('22222222-2222-2222-2222-222222222227', 'plant7', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7', now()),
('22222222-2222-2222-2222-222222222228', 'plant8', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa8', now()),
('22222222-2222-2222-2222-222222222229', 'plant9', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa9', now()),
('22222222-2222-2222-2222-22222222222a', 'plant10', '$2b$10$yJEjCGLyS2IJ0f2H0XH1f.tsKAwrvqQu4EslRUkvrekzS6nacqLuO', 'PLANT_OPERATOR', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10', now());
