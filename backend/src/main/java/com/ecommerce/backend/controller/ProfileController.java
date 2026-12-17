package com.ecommerce.backend.controller;

import java.security.Principal;
import java.util.UUID;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.dto.CustomerProfile;
import com.ecommerce.backend.service.AuthService;
import com.ecommerce.backend.service.ProfileService;

@RestController
public class ProfileController {

	private final AuthService auth;
	private final ProfileService profiles;

	public ProfileController(AuthService auth, ProfileService profiles) {
		this.auth = auth;
		this.profiles = profiles;
	}

	@GetMapping("/api/profile")
	public CustomerProfile mine(Principal principal) {
		return profiles.get(auth.getCurrentUser(principal.getName()).id());
	}

	@PutMapping("/api/profile")
	public CustomerProfile update(Principal principal, @Valid @RequestBody CustomerProfile profile) {
		return profiles.save(auth.getCurrentUser(principal.getName()).id(), profile);
	}

	@GetMapping("/api/admin/users/{id}/profile")
	public CustomerProfile get(@PathVariable UUID id) {
		return profiles.get(id);
	}

	@PutMapping("/api/admin/users/{id}/profile")
	public CustomerProfile replace(@PathVariable UUID id, @Valid @RequestBody CustomerProfile profile) {
		return profiles.save(id, profile);
	}
}
