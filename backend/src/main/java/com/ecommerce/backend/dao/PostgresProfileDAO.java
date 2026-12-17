package com.ecommerce.backend.dao;

import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.dto.CustomerProfile;

@Repository
public class PostgresProfileDAO implements ProfileDAO {

	private final JdbcClient jdbc;
	private final JsonMapper mapper;

	public PostgresProfileDAO(JdbcClient jdbc, JsonMapper mapper) {
		this.jdbc = jdbc;
		this.mapper = mapper;
	}

	@Override
	public Optional<CustomerProfile> findByUserId(UUID id) {
		return jdbc.sql("SELECT details FROM customer_profiles WHERE user_id = ?").param(id)
				.query(String.class).optional().map(json -> mapper.readValue(json, CustomerProfile.class));
	}

	@Override
	public boolean save(UUID id, CustomerProfile profile) {
		// Selecting the account in the same statement prevents a write for a missing user.
		return jdbc.sql("""
				INSERT INTO customer_profiles (user_id, details)
				SELECT id, CAST(? AS jsonb) FROM users WHERE id = ?
				ON CONFLICT (user_id) DO UPDATE SET details = EXCLUDED.details
				""").params(mapper.writeValueAsString(profile), id).update() == 1;
	}
}
