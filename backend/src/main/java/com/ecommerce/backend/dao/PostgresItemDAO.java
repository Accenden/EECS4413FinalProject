package com.ecommerce.backend.dao;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.dto.StockChange;
import com.ecommerce.backend.model.Drink;
import com.ecommerce.backend.model.Item;
import com.ecommerce.backend.model.ItemQuery;

@Repository
public class PostgresItemDAO implements ItemDAO {

	private static final String SELECT = "SELECT id, name, category, brand, model, price, description, stock, active, drink FROM items";
	private final JdbcClient jdbc;
	private final JsonMapper mapper;

	public PostgresItemDAO(JdbcClient jdbc, JsonMapper mapper) {
		this.jdbc = jdbc;
		this.mapper = mapper;
	}

	private Item mapItem(ResultSet row, int index) throws SQLException {
		String drink = row.getString("drink");
		return new Item(row.getObject("id", UUID.class), row.getString("name"), row.getString("category"),
				row.getString("brand"), row.getString("model"), row.getBigDecimal("price"), row.getString("description"),
				row.getInt("stock"), row.getBoolean("active"), drink == null ? null : mapper.readValue(drink, Drink.class));
	}

	private String drinkJson(Item item) {
		return item.drink() == null ? null : mapper.writeValueAsString(item.drink());
	}

	@Override
	public List<Item> findAll(ItemQuery query) {
		var sql = new StringBuilder(SELECT).append(" WHERE active");
		Map<String, Object> params = new HashMap<>();
		addFilter(sql, params, "category", query.categories());
		addFilter(sql, params, "brand", query.brands());
		addFilter(sql, params, "model", query.models());
		if (!query.search().isEmpty()) {
			sql.append(" AND strpos(lower(concat_ws(' ', name, description, category, brand, model, drink->>'flavour')), lower(:term)) > 0");
			params.put("term", query.search());
		}

		// Only fixed column names and enum choices become SQL. Filter values are bound separately.
		sql.append(query.sort() == ItemQuery.Sort.PRICE ? " ORDER BY price" : " ORDER BY lower(name)");
		sql.append(query.direction() == ItemQuery.Direction.DESC ? " DESC" : " ASC");
		sql.append(", id");
		return jdbc.sql(sql.toString()).params(params).query(this::mapItem).list();
	}

	private void addFilter(StringBuilder sql, Map<String, Object> params, String column, List<String> values) {
		if (!values.isEmpty()) {
			sql.append(" AND lower(").append(column).append(") IN (:").append(column).append(")");
			params.put(column, values.stream().map(value -> value.toLowerCase(Locale.ROOT)).toList());
		}
	}

	@Override
	public Optional<Item> findById(UUID id) {
		return jdbc.sql(SELECT + " WHERE active AND id = ?").param(id).query(this::mapItem).optional();
	}

	@Override
	public List<Item> inventory() {
		return jdbc.sql(SELECT + " ORDER BY lower(name), id").query(this::mapItem).list();
	}

	@Override
	public void insert(Item item) {
		jdbc.sql("""
				INSERT INTO items (id, name, category, brand, model, price, description, stock, active, drink)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS jsonb))
				""")
				.params(item.id(), item.name(), item.category(), item.brand(), item.model(), item.price(),
						item.description(), item.stock(), item.active(), drinkJson(item)).update();
	}

	@Override
	public boolean update(Item item) {
		return jdbc.sql("""
				UPDATE items SET name = ?, category = ?, brand = ?, model = ?, price = ?,
				    description = ?, stock = ?, active = ?, drink = CAST(? AS jsonb) WHERE id = ?
				""")
				.params(item.name(), item.category(), item.brand(), item.model(), item.price(),
						item.description(), item.stock(), item.active(), drinkJson(item), item.id()).update() == 1;
	}

	@Override
	public boolean archive(UUID id) {
		return jdbc.sql("UPDATE items SET active = false WHERE id = ?").param(id).update() == 1;
	}

	@Override
	public boolean deductStock(Item item, int quantity) {
		// Test availability and subtract in one statement so two buyers cannot buy the last unit.
		return jdbc.sql("""
				UPDATE items SET stock = stock - ?
				WHERE id = ? AND active AND price = ? AND stock >= ?
				""").params(quantity, item.id(), item.price(), quantity).update() == 1;
	}

	@Override
	public boolean restoreStock(UUID id, int quantity) {
		return jdbc.sql("UPDATE items SET stock = stock + ? WHERE id = ? AND stock <= ?")
				.params(quantity, id, Integer.MAX_VALUE - quantity).update() == 1;
	}

	@Override
	public List<StockChange> history(UUID id) {
		return jdbc.sql("SELECT * FROM inventory_history WHERE item_id = ? ORDER BY id DESC")
				.param(id).query((row, index) -> new StockChange(id, row.getObject("previous_stock", Integer.class),
						row.getInt("stock"), row.getBoolean("active"), row.getTimestamp("changed_at").toInstant())).list();
	}
}
