-- Current totals exclude cancelled orders. Sales use checkout prices.
SELECT count(*) AS orders, coalesce(sum(total), 0) AS revenue
FROM orders WHERE status <> 'CANCELLED';

SELECT i.item_id, max(i.item_name) AS sample_name, sum(i.quantity) AS units,
       sum(i.quantity * i.unit_price) AS revenue
FROM order_items i JOIN orders o ON o.id = i.order_id
WHERE o.status <> 'CANCELLED'
GROUP BY i.item_id ORDER BY units DESC, i.item_id LIMIT 10;

SELECT name, stock FROM items WHERE active AND stock <= 5 ORDER BY stock, name;
