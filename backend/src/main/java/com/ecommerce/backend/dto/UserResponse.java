package com.ecommerce.backend.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import com.ecommerce.backend.model.User;

public record UserResponse(UUID id, String username, LocalDateTime createdAt) {

	public static UserResponse from(User user) {
		return new UserResponse(user.getId(), user.getUsername(), user.getCreatedAt());
	}
}
