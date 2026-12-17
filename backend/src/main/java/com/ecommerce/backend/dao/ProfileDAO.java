package com.ecommerce.backend.dao;

import java.util.Optional;
import java.util.UUID;

import com.ecommerce.backend.dto.CustomerProfile;

public interface ProfileDAO {

	Optional<CustomerProfile> findByUserId(UUID id);

	boolean save(UUID id, CustomerProfile profile);
}
