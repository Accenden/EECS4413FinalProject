package com.ecommerce.backend.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ShippingAddress(
		@NotBlank(message = "Recipient name is required") @Size(max = 120) String recipientName,
		@NotBlank(message = "Street address is required") @Size(max = 200) String addressLine1,
		@Size(max = 200) String addressLine2,
		@NotBlank(message = "City is required") @Size(max = 100) String city,
		@Size(max = 100) String region,
		@NotBlank(message = "Postal code is required") @Size(max = 20) String postalCode,
		@NotBlank(message = "Country is required") @Size(max = 100) String country) {

	@Override
	public String toString() {
		return "ShippingAddress[REDACTED]";
	}
}
