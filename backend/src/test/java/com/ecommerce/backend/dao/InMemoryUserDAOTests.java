package com.ecommerce.backend.dao;

import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;

import com.ecommerce.backend.exception.UsernameAlreadyExistsException;
import com.ecommerce.backend.model.User;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class InMemoryUserDAOTests {

	private final UserDAO users = new InMemoryUserDAO();

	@Test
	void missingUserReturnsEmptyLookups() {
		assertThat(users.findByUsername("alice")).isEmpty();
		assertThat(users.findById(UUID.randomUUID())).isEmpty();
		assertThat(users.existsByUsername("alice")).isFalse();
	}

	@Test
	void savedUsersCanBeFoundByUsernameAndId() {
		User alice = new User("alice", "hash");
		assertThat(users.save(alice)).isSameAs(alice);
		users.save(new User("bob", "another-hash"));

		assertThat(users.existsByUsername("alice")).isTrue();
		assertThat(users.findByUsername("alice")).contains(alice);
		assertThat(users.findById(alice.getId())).contains(alice);
	}

	@Test
	void duplicateUsernameLeavesBothLookupsUnchanged() {
		User original = users.save(new User("alice", "hash"));
		User duplicate = new User("alice", "different-hash");

		assertThatThrownBy(() -> users.save(duplicate))
				.isInstanceOf(UsernameAlreadyExistsException.class);

		assertThat(users.findByUsername("alice")).contains(original);
		assertThat(users.findById(original.getId())).contains(original);
		assertThat(users.findById(duplicate.getId())).isEmpty();
	}

	@Test
	void duplicateIdCannotReplaceAnAccount() {
		User original = users.save(new User("alice", "hash"));
		User duplicate = new User(original.getId(), "bob", "another-hash", original.getCreatedAt());

		assertThatThrownBy(() -> users.save(duplicate)).isInstanceOf(IllegalStateException.class);
		assertThat(users.findById(original.getId())).contains(original);
		assertThat(users.existsByUsername("bob")).isFalse();
	}

	@Test
	void concurrentRegistrationsForOneUsernameSaveExactlyOneAccount() throws Exception {
		var start = new CyclicBarrier(2);
		User first = new User("alice", "first-hash");
		User second = new User("alice", "second-hash");

		try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
			var firstResult = executor.submit(() -> trySave(start, first));
			var secondResult = executor.submit(() -> trySave(start, second));

			boolean firstSaved = firstResult.get();
			assertThat(firstSaved).isNotEqualTo(secondResult.get());
			User winner = firstSaved ? first : second;
			User rejected = firstSaved ? second : first;
			assertThat(users.findByUsername("alice")).contains(winner);
			assertThat(users.findById(winner.getId())).contains(winner);
			assertThat(users.findById(rejected.getId())).isEmpty();
		}
	}

	private boolean trySave(CyclicBarrier start, User user) throws Exception {
		start.await(5, TimeUnit.SECONDS);
		try {
			users.save(user);
			return true;
		}
		catch (UsernameAlreadyExistsException ex) {
			return false;
		}
	}
}
