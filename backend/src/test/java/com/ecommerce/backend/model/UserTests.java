package com.ecommerce.backend.model;

import java.time.LocalDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

class UserTests {

	@Test
	void newUsersReceiveGeneratedIdsAndTimestamps() {
		User first = new User("alice", "hash");
		User second = new User("bob", "hash");

		assertThat(first.getId()).isNotNull().isNotEqualTo(second.getId());
		assertThat(second.getId()).isNotNull();
		assertThat(first.getCreatedAt()).isNotNull();
		assertThat(second.getCreatedAt()).isNotNull();
	}

	@Test
	void restoredUserPreservesStoredValues() {
		UUID id = UUID.randomUUID();
		LocalDateTime createdAt = LocalDateTime.of(2026, 1, 1, 0, 0);
		User user = new User(id, "alice", "stored-hash", createdAt);

		assertThat(user.getId()).isEqualTo(id);
		assertThat(user.getUsername()).isEqualTo("alice");
		assertThat(user.getPasswordHash()).isEqualTo("stored-hash");
		assertThat(user.getCreatedAt()).isEqualTo(createdAt);
	}

	@Test
	void jsonExcludesPasswordHash() {
		User user = new User("alice", "stored-hash");

		assertThat(new JsonMapper().writeValueAsString(user))
				.contains("alice")
				.doesNotContain("passwordHash", "stored-hash");
	}
}
