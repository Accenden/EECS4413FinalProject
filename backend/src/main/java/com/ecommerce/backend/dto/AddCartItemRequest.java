package com.ecommerce.backend.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AddCartItemRequest(
		@NotNull(message = "Item ID is required") UUID itemId,
		@NotNull(message = "Quantity is required") @Positive(message = "Quantity must be positive") Integer quantity) {
}
