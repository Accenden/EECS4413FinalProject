CREATE TABLE customer_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    details JSONB NOT NULL CHECK (jsonb_typeof(details) = 'object')
);

CREATE INDEX orders_customer_idx ON orders(user_id, created_at DESC);
CREATE INDEX order_items_product_idx ON order_items(item_id, order_id);

CREATE TABLE inventory_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id UUID NOT NULL REFERENCES items(id),
    previous_stock INTEGER,
    stock INTEGER NOT NULL,
    active BOOLEAN NOT NULL,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX inventory_item_idx ON inventory_history(item_id, id DESC);

-- Baseline includes only the known state at migration time.
INSERT INTO inventory_history(item_id, stock, active)
SELECT id, stock, active FROM items;

-- Record checkout, cancellation and manual changes in the same transaction.
CREATE FUNCTION log_inventory_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' OR OLD.stock <> NEW.stock OR OLD.active <> NEW.active THEN
        INSERT INTO inventory_history(item_id, previous_stock, stock, active)
        VALUES (NEW.id, OLD.stock, NEW.stock, NEW.active);
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER inventory_changed AFTER INSERT OR UPDATE OF stock, active ON items
FOR EACH ROW EXECUTE FUNCTION log_inventory_change();
