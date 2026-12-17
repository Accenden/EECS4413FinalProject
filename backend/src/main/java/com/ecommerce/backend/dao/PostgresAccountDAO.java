package com.ecommerce.backend.dao;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.ecommerce.backend.model.Account;

@Repository
public class PostgresAccountDAO implements AccountDAO {

	private static final String FIELDS = "id, username, role, enabled, created_at";
	private static final RowMapper<Account> ACCOUNT = (row, index) -> new Account(
			row.getObject("id", UUID.class), row.getString("username"), row.getString("role"),
			row.getBoolean("enabled"), row.getTimestamp("created_at").toInstant());

	private final JdbcClient jdbc;

	public PostgresAccountDAO(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	@Override
	public List<Account> findAll() {
		return jdbc.sql("SELECT " + FIELDS + " FROM users ORDER BY username").query(ACCOUNT).list();
	}

	@Override
	public Optional<Account> findByUsername(String username) {
		return jdbc.sql("SELECT " + FIELDS + " FROM users WHERE username = ?")
				.param(username).query(ACCOUNT).optional();
	}

	@Override
	public Optional<Account> setEnabled(UUID id, boolean enabled) {
		return jdbc.sql("UPDATE users SET enabled = ? WHERE id = ? RETURNING " + FIELDS)
				.params(enabled, id).query(ACCOUNT).optional();
	}
}
