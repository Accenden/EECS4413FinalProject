CREATE TABLE orders (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    idempotency_key UUID,
    created_at TIMESTAMPTZ NOT NULL,
    total NUMERIC(24, 2) NOT NULL CHECK (total >= 0),
    payment_status TEXT NOT NULL CHECK (payment_status = 'SIMULATED_APPROVED'),
    recipient_name VARCHAR(120) NOT NULL,
    address_line_1 VARCHAR(200) NOT NULL,
    address_line_2 VARCHAR(200),
    city VARCHAR(100) NOT NULL,
    region VARCHAR(100),
    postal_code VARCHAR(20) NOT NULL,
    country VARCHAR(100) NOT NULL,
    UNIQUE (user_id, idempotency_key)
);

-- Preserve the purchased product and price even if the catalogue changes later.
CREATE TABLE order_items (
    order_id UUID NOT NULL REFERENCES orders(id),
    item_id UUID NOT NULL,
    item_name TEXT NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (order_id, item_id)
);
