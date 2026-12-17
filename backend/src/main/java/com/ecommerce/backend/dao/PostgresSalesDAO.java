package com.ecommerce.backend.dao;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.ecommerce.backend.dto.Sale;
import com.ecommerce.backend.dto.SaleDetails;
import com.ecommerce.backend.model.OrderStatus;
import com.ecommerce.backend.model.ShippingAddress;

@Repository
public class PostgresSalesDAO implements SalesDAO {

	private static final String SELECT = """
			SELECT o.*, u.username FROM orders o JOIN users u ON u.id = o.user_id
			""";
	private final JdbcClient jdbc;

	public PostgresSalesDAO(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	private Sale mapSale(ResultSet row, int index) throws SQLException {
		return new Sale(row.getObject("id", UUID.class), row.getObject("user_id", UUID.class),
				row.getString("username"), row.getTimestamp("created_at").toInstant(), row.getBigDecimal("total"),
				row.getString("payment_status"), OrderStatus.valueOf(row.getString("status")), row.getBoolean("stock_deducted"));
	}

	@Override
	public List<Sale> findAll(OrderStatus status, UUID userId, UUID productId, Instant start, Instant endExclusive) {
		var sql = new StringBuilder(SELECT).append(" WHERE TRUE");
		List<Object> params = new ArrayList<>();
		if (status != null) {
			sql.append(" AND o.status = ?");
			params.add(status.name());
		}
		if (userId != null) {
			sql.append(" AND o.user_id = ?");
			params.add(userId);
		}
		if (productId != null) {
			sql.append(" AND EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.id AND i.item_id = ?)");
			params.add(productId);
		}
		if (start != null) {
			sql.append(" AND o.created_at >= ?");
			params.add(start.atOffset(ZoneOffset.UTC));
		}
		if (endExclusive != null) {
			sql.append(" AND o.created_at < ?");
			params.add(endExclusive.atOffset(ZoneOffset.UTC));
		}
		sql.append(" ORDER BY o.created_at DESC, o.id");
		return jdbc.sql(sql.toString()).params(params).query(this::mapSale).list();
	}

	@Override
	public Optional<SaleDetails> findById(UUID id, UUID owner) {
		// Restrict customer reads in SQL so another buyer's order looks like a missing order.
		String predicate = owner == null ? " WHERE o.id = ?" : " WHERE o.id = ? AND o.user_id = ?";
		var query = jdbc.sql(SELECT + predicate).param(id);
		if (owner != null) {
			query = query.param(owner);
		}
		return query.query((row, index) -> {
			var address = new ShippingAddress(row.getString("recipient_name"), row.getString("address_line_1"),
					row.getString("address_line_2"), row.getString("city"), row.getString("region"),
					row.getString("postal_code"), row.getString("country"));
			return new SaleDetails(mapSale(row, index), address, lines(id), owner == null ? history(id) : List.of());
		}).optional();
	}

	private List<SaleDetails.Line> lines(UUID id) {
		return jdbc.sql("SELECT * FROM order_items WHERE order_id = ? ORDER BY item_id").param(id)
				.query((row, index) -> new SaleDetails.Line(row.getObject("item_id", UUID.class),
						row.getString("item_name"), row.getString("brand"), row.getString("model"),
						row.getInt("quantity"), row.getBigDecimal("unit_price"))).list();
	}

	private List<SaleDetails.Change> history(UUID id) {
		return jdbc.sql("""
				SELECT h.status, u.username, h.changed_at FROM order_status_history h
				JOIN users u ON u.id = h.changed_by WHERE h.order_id = ? ORDER BY h.id
				""").param(id).query((row, index) -> new SaleDetails.Change(
						OrderStatus.valueOf(row.getString("status")), row.getString("username"),
						row.getTimestamp("changed_at").toInstant())).list();
	}

	@Override
	public boolean changeStatus(Sale sale, OrderStatus next, String actor) {
		// Only one concurrent change can succeed from the previously observed status.
		int changed = jdbc.sql("UPDATE orders SET status = ? WHERE id = ? AND status = ?")
				.params(next.name(), sale.id(), sale.status().name()).update();
		if (changed == 0) {
			return false;
		}
		jdbc.sql("""
				INSERT INTO order_status_history (order_id, status, changed_by)
				VALUES (?, ?, (SELECT id FROM users WHERE username = ?))
				""").params(sale.id(), next.name(), actor).update();
		return true;
	}
}
