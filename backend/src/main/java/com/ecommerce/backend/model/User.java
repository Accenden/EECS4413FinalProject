package com.ecommerce.backend.model;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Objects;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonIgnore;

public final class User {

	private final UUID id;
	private final String username;
	private final String passwordHash;
	private final LocalDateTime createdAt;

	public User(String username, String passwordHash) {
		this(UUID.randomUUID(), username, passwordHash, LocalDateTime.now(ZoneOffset.UTC));
	}

	// A DAO can restore an existing account without generating a new ID or timestamp.
	public User(UUID id, String username, String passwordHash, LocalDateTime createdAt) {
		this.id = Objects.requireNonNull(id, "id");
		this.username = Objects.requireNonNull(username, "username");
		this.passwordHash = Objects.requireNonNull(passwordHash, "passwordHash");
		this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
	}

	public UUID getId() {
		return id;
	}

	public String getUsername() {
		return username;
	}

	@JsonIgnore
	public String getPasswordHash() {
		return passwordHash;
	}

	public LocalDateTime getCreatedAt() {
		return createdAt;
	}
}
