-- Optional expansion for the 20 drinks installed by Flyway V7.
INSERT INTO items (id, name, category, brand, model, price, description, stock) VALUES
    ('44130601-0000-4000-8000-000000000001', 'Peach Freeze', 'Zero Sugar', 'Helix', 'PF473', 3.99, 'Sugar-free white peach energy drink, 473 mL.', 3),
    ('44130601-0000-4000-8000-000000000002', 'Kiwi Spark', 'Zero Sugar', 'Orbit', 'KS250', 2.49, 'Sugar-free kiwi energy drink, 250 mL.', 20),
    ('44130601-0000-4000-8000-000000000003', 'Polar Melon', 'Zero Sugar', 'Nord', 'PM355', 3.49, 'Sugar-free watermelon energy drink, 355 mL.', 8),
    ('44130601-0000-4000-8000-000000000004', 'Ginger Bolt', 'Classic', 'Helix', 'GB330', 2.99, 'Sparkling ginger energy drink, 330 mL.', 11),
    ('44130601-0000-4000-8000-000000000005', 'Lemon Dash', 'Classic', 'Nord', 'LD500', 4.49, 'Sparkling lemonade energy drink, 500 mL.', 2),
    ('44130601-0000-4000-8000-000000000006', 'Blue Fizz', 'Classic', 'Orbit', 'BF250', 2.49, 'Blue raspberry energy drink, 250 mL.', 0),
    ('44130601-0000-4000-8000-000000000007', 'Ruby Punch', 'Juice', 'Helix', 'RP500', 4.99, 'Energy drink with pomegranate juice, 500 mL.', 7),
    ('44130601-0000-4000-8000-000000000008', 'Sunset Orange', 'Juice', 'Orbit', 'SO355', 3.49, 'Energy drink with blood orange juice, 355 mL.', 12),
    ('44130601-0000-4000-8000-000000000009', 'Apple Surge', 'Juice', 'Nord', 'AS473', 3.99, 'Energy drink with green apple juice, 473 mL.', 4)
ON CONFLICT (id) DO NOTHING;
