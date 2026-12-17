package com.ecommerce.backend.dto;

import com.ecommerce.backend.model.ShippingAddress;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record CustomerProfile(
		@NotBlank @Size(max = 120) String fullName,
		@Email @Size(max = 254) String email,
		@Size(max = 30) String phone,
		@Valid ShippingAddress shipping,
		@Valid SavedPayment payment) {

	// Only simulator tokens are accepted. No card number or CVV is persisted.
	public enum Token { TEST_APPROVE, TEST_DECLINE }

	public record SavedPayment(@NotNull Token token, @Min(1) @Max(12) int expiryMonth,
			@Min(1000) @Max(9999) int expiryYear) {}

	@Override
	public String toString() {
		return "CustomerProfile[REDACTED]";
	}
}
