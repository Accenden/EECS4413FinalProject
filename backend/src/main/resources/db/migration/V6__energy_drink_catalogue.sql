-- Retire the old samples by ID and name, including the optional demo set.
-- New IDs keep old carts, order cancellations and stock history tied to the original products.
UPDATE items SET active = false
WHERE active AND (id, name) IN (
    ('b1219a49-5d07-437a-a2ce-000000000001'::uuid, 'Studio Headphones'),
    ('b1219a49-5d07-437a-a2ce-000000000002'::uuid, 'Compact Keyboard'),
    ('b1219a49-5d07-437a-a2ce-000000000003'::uuid, 'Travel Mouse'),
    ('b1219a49-5d07-437a-a2ce-000000000004'::uuid, 'Mechanical Keyboard'),
    ('b1219a49-5d07-437a-a2ce-000000000005'::uuid, 'Everyday Headphones'),
    ('b1219a49-5d07-437a-a2ce-000000000006'::uuid, 'Ergonomic Mouse'),
    ('44130000-0000-4000-8000-000000000001'::uuid, 'Split Keyboard'),
    ('44130000-0000-4000-8000-000000000002'::uuid, 'Quiet Keyboard'),
    ('44130000-0000-4000-8000-000000000003'::uuid, 'Mini Keyboard'),
    ('44130000-0000-4000-8000-000000000004'::uuid, 'Vertical Mouse'),
    ('44130000-0000-4000-8000-000000000005'::uuid, 'Precision Mouse'),
    ('44130000-0000-4000-8000-000000000006'::uuid, 'Silent Mouse'),
    ('44130000-0000-4000-8000-000000000007'::uuid, 'Monitor Headphones'),
    ('44130000-0000-4000-8000-000000000008'::uuid, 'Travel Headphones'),
    ('44130000-0000-4000-8000-000000000009'::uuid, 'Wireless Headphones')
);

INSERT INTO items (id, name, category, brand, model, price, description, stock) VALUES
    ('44130600-0000-4000-8000-000000000001', 'Solar Mango', 'Juice', 'Orbit', 'SM500', 4.99,
     'A 500 mL energy drink with mango juice and a splash of pineapple.', 100),
    ('44130600-0000-4000-8000-000000000002', 'Arctic Berry', 'Zero Sugar', 'Nord', 'AB355', 3.49,
     'A sugar-free sparkling energy drink with blueberry and raspberry in a 355 mL can.', 100),
    ('44130600-0000-4000-8000-000000000003', 'Tropical Lime', 'Classic', 'Orbit', 'TL250', 2.49,
     'A 250 mL sparkling energy drink with tangy lime and passion fruit.', 100),
    ('44130600-0000-4000-8000-000000000004', 'Midnight Cherry', 'Zero Sugar', 'Nord', 'MC473', 3.99,
     'A 473 mL sugar-free energy drink with dark cherry and a hint of vanilla.', 100),
    ('44130600-0000-4000-8000-000000000005', 'Island Guava', 'Juice', 'Nord', 'IG355', 3.49,
     'A 355 mL energy drink with pink guava juice and a tart lime finish.', 100),
    ('44130600-0000-4000-8000-000000000006', 'Citrus Rush', 'Classic', 'Nord', 'CR330', 2.99,
     'A 330 mL sparkling energy drink with orange and grapefruit.', 100);
