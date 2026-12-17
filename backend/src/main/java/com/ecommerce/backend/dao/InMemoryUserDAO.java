package com.ecommerce.backend.dao;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import com.ecommerce.backend.exception.UsernameAlreadyExistsException;
import com.ecommerce.backend.model.User;

public class InMemoryUserDAO implements UserDAO {

	private final Map<String, User> usersByUsername = new HashMap<>();
	private final Map<UUID, User> usersById = new HashMap<>();

	// Use one lock for both maps so concurrent registrations cannot claim the
	// same username and readers never see a partially saved user.
	@Override
	public synchronized User save(User user) {
		if (usersByUsername.containsKey(user.getUsername())) {
			throw new UsernameAlreadyExistsException();
		}
		if (usersById.containsKey(user.getId())) {
			throw new IllegalStateException("User ID already exists");
		}

		usersByUsername.put(user.getUsername(), user);
		usersById.put(user.getId(), user);
		return user;
	}

	@Override
	public synchronized Optional<User> findByUsername(String username) {
		return Optional.ofNullable(usersByUsername.get(username));
	}

	@Override
	public synchronized Optional<User> findById(UUID id) {
		return Optional.ofNullable(usersById.get(id));
	}

	@Override
	public synchronized boolean existsByUsername(String username) {
		return usersByUsername.containsKey(username);
	}
}
