package com.ecommerce.backend.dao;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.ecommerce.backend.model.Account;

public interface AccountDAO {

	List<Account> findAll();

	Optional<Account> findByUsername(String username);

	Optional<Account> setEnabled(UUID id, boolean enabled);
}
