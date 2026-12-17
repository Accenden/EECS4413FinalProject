package com.ecommerce.backend.dao;

import java.util.Optional;
import java.util.UUID;

import com.ecommerce.backend.model.User;

public interface UserDAO {

	// Insert only. A duplicate username or ID must never overwrite an existing account.
	User save(User user);

	Optional<User> findByUsername(String username);

	Optional<User> findById(UUID id);

	boolean existsByUsername(String username);
}
