package com.ecommerce.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotNull(message = "Username is required")
		@Pattern(regexp = "[A-Za-z0-9_-]{3,32}",
				message = "Username must be 3–32 letters (A–Z), digits, underscores or hyphens") String username,
		@NotBlank(message = "Password is required")
		@Size(min = 15, max = 128, message = "Password must be 15–128 characters")
		@JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String password,
		@Valid CustomerProfile profile) {

	public RegisterRequest(String username, String password) {
		this(username, password, null);
	}

	// The default record toString would include the raw password in logs.
	@Override
	public String toString() {
		return "RegisterRequest[username=" + username + ", password=[REDACTED]]";
	}
}
