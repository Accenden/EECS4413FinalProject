package com.ecommerce.backend.dao;

import java.time.ZoneOffset;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.ecommerce.backend.exception.DuplicateCheckoutException;
import com.ecommerce.backend.model.Order;

@Repository
public class PostgresOrderDAO implements OrderDAO {

	private final JdbcClient jdbc;

	public PostgresOrderDAO(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	@Override
	public void save(Order order, UUID idempotencyKey) {
		var shipping = order.shipping();
		// The unique key also protects against simultaneous retries from the same user.
		int inserted = jdbc.sql("""
				INSERT INTO orders (id, user_id, idempotency_key, created_at, total, payment_status, stock_deducted,
				    recipient_name, address_line_1, address_line_2, city, region, postal_code, country)
				VALUES (?, ?, ?, ?, ?, 'SIMULATED_APPROVED', TRUE, ?, ?, ?, ?, ?, ?, ?)
				ON CONFLICT (user_id, idempotency_key) DO NOTHING
				""")
				.params(order.id(), order.userId(), idempotencyKey, order.createdAt().atOffset(ZoneOffset.UTC),
						order.total(), shipping.recipientName(), shipping.addressLine1(), shipping.addressLine2(),
						shipping.city(), shipping.region(), shipping.postalCode(), shipping.country())
				.update();
		if (inserted == 0) {
			throw new DuplicateCheckoutException();
		}

		for (var line : order.lines()) {
			var item = line.item();
			jdbc.sql("""
					INSERT INTO order_items (order_id, item_id, item_name, brand, model, quantity, unit_price)
					VALUES (?, ?, ?, ?, ?, ?, ?)
					""")
					.params(order.id(), item.id(), item.name(), item.brand(), item.model(), line.quantity(), item.price())
					.update();
		}
	}
}
