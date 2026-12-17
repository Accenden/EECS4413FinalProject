package com.ecommerce.backend.dao;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;

import com.ecommerce.backend.TestDatabase;
import com.ecommerce.backend.exception.UsernameAlreadyExistsException;
import com.ecommerce.backend.model.User;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabase.class)
class PostgresUserDAOTests {

	@Autowired
	private UserDAO users;

	@Test
	void restoresTheStoredAccountAndRejectsIdReuse() {
		var createdAt = LocalDateTime.of(2026, 1, 2, 12, 30);
		var user = new User(UUID.randomUUID(), "stored_user", "stored-hash", createdAt);
		users.save(user);

		User restored = users.findById(user.getId()).orElseThrow();
		assertThat(restored.getCreatedAt()).isEqualTo(createdAt);
		assertThat(restored.getPasswordHash()).isEqualTo("stored-hash");
		assertThat(users.existsByUsername("stored_user")).isTrue();

		var duplicate = new User(user.getId(), "another_name", "another-hash", createdAt);
		assertThatThrownBy(() -> users.save(duplicate)).isInstanceOf(IllegalStateException.class);
		assertThat(users.existsByUsername("another_name")).isFalse();
	}

	@Test
	void onlyOneConcurrentRegistrationCanClaimAUsername() throws Exception {
		var start = new CyclicBarrier(2);
		try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
			var first = executor.submit(() -> trySave(start, "first-hash"));
			var second = executor.submit(() -> trySave(start, "second-hash"));
			boolean firstSaved = first.get();
			assertThat(firstSaved).isNotEqualTo(second.get());
			var saved = users.findByUsername("concurrent_user").orElseThrow();
			assertThat(saved.getPasswordHash()).isEqualTo(firstSaved ? "first-hash" : "second-hash");
		}
	}

	private boolean trySave(CyclicBarrier start, String hash) throws Exception {
		start.await(5, TimeUnit.SECONDS);
		try {
			users.save(new User("concurrent_user", hash));
			return true;
		}
		catch (UsernameAlreadyExistsException duplicate) {
			return false;
		}
	}
}
