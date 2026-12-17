ALTER TABLE users
    ADD COLUMN role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    ADD COLUMN enabled BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE items
    ADD COLUMN stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;

-- Give only the six demo products starting stock.
UPDATE items SET stock = 100
WHERE id BETWEEN 'b1219a49-5d07-437a-a2ce-000000000001' AND 'b1219a49-5d07-437a-a2ce-000000000006';

-- Purchases before inventory tracking did not deduct any stock.
ALTER TABLE orders
    ADD COLUMN status TEXT NOT NULL DEFAULT 'PLACED'
        CHECK (status IN ('PLACED', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    ADD COLUMN stock_deducted BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX orders_created_at_idx ON orders (created_at DESC);

CREATE TABLE order_status_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id),
    status TEXT NOT NULL CHECK (status IN ('SHIPPED', 'DELIVERED', 'CANCELLED')),
    changed_by UUID NOT NULL REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX order_history_idx ON order_status_history (order_id, id);
