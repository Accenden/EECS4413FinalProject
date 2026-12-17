package com.ecommerce.backend.service;

import java.util.UUID;

import org.springframework.stereotype.Service;

import com.ecommerce.backend.dao.ProfileDAO;
import com.ecommerce.backend.dto.CustomerProfile;
import com.ecommerce.backend.exception.RecordNotFoundException;

@Service
public class ProfileService {

	private final ProfileDAO profiles;

	public ProfileService(ProfileDAO profiles) {
		this.profiles = profiles;
	}

	public CustomerProfile get(UUID id) {
		return profiles.findByUserId(id)
				.orElseThrow(() -> new RecordNotFoundException("Profile not found"));
	}

	public CustomerProfile save(UUID id, CustomerProfile profile) {
		if (!profiles.save(id, profile)) {
			throw new RecordNotFoundException("Account not found");
		}
		return profile;
	}
}
