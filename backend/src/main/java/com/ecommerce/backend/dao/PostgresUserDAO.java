package com.ecommerce.backend.dao;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.ecommerce.backend.exception.UsernameAlreadyExistsException;
import com.ecommerce.backend.model.User;

@Repository
public class PostgresUserDAO implements UserDAO {

	private static final RowMapper<User> USER = (row, index) -> new User(
			row.getObject("id", UUID.class), row.getString("username"), row.getString("password_hash"),
			row.getObject("created_at", OffsetDateTime.class).withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime());

	private final JdbcClient jdbc;

	public PostgresUserDAO(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	@Override
	public User save(User user) {
		// Let the unique constraint decide which simultaneous registration succeeds.
		try {
			return jdbc.sql("""
					INSERT INTO users (id, username, password_hash, created_at)
					VALUES (?, ?, ?, ?)
					ON CONFLICT (username) DO NOTHING
					RETURNING id, username, password_hash, created_at
					""")
					.params(user.getId(), user.getUsername(), user.getPasswordHash(),
							user.getCreatedAt().atOffset(ZoneOffset.UTC))
					.query(USER).optional().orElseThrow(UsernameAlreadyExistsException::new);
		}
		catch (DuplicateKeyException duplicateId) {
			throw new IllegalStateException("User ID already exists", duplicateId);
		}
	}

	@Override
	public Optional<User> findByUsername(String username) {
		return jdbc.sql("SELECT id, username, password_hash, created_at FROM users WHERE username = ?")
				.param(username).query(USER).optional();
	}

	@Override
	public Optional<User> findById(UUID id) {
		return jdbc.sql("SELECT id, username, password_hash, created_at FROM users WHERE id = ?")
				.param(id).query(USER).optional();
	}

	@Override
	public boolean existsByUsername(String username) {
		return jdbc.sql("SELECT EXISTS (SELECT 1 FROM users WHERE username = ?)")
				.param(username).query(Boolean.class).single();
	}
}
