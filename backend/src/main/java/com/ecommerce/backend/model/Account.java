package com.ecommerce.backend.model;

import java.time.Instant;
import java.util.UUID;

public record Account(UUID id, String username, String role, boolean enabled, Instant createdAt) {

	public boolean hasAdminRole() {
		return "ADMIN".equals(role);
	}
}
