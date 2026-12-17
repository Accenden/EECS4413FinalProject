package com.ecommerce.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import com.ecommerce.backend.model.ShippingAddress;

public record CheckoutRequest(
		@Valid ShippingAddress shipping,
		@Valid
		@JsonProperty(access = JsonProperty.Access.WRITE_ONLY) Card card,
		Boolean useSavedShipping, Boolean useSavedPayment) {

	public CheckoutRequest {
		useSavedShipping = Boolean.TRUE.equals(useSavedShipping);
		useSavedPayment = Boolean.TRUE.equals(useSavedPayment);
	}

	@AssertTrue(message = "Choose either saved or temporary shipping and payment")
	public boolean isSelectionValid() {
		// Each choice needs exactly one source, saved or supplied for this order.
		return useSavedShipping == (shipping == null) && useSavedPayment == (card == null);
	}

	public record Card(
			@NotBlank(message = "Cardholder name is required") @Size(max = 120) String cardholderName,
			@NotNull(message = "Test card number is required")
			@JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String number,
			@Min(1) @Max(12) int expiryMonth,
			@Min(1000) @Max(9999) int expiryYear,
			@NotNull(message = "CVV is required") @Pattern(regexp = "[0-9]{3}", message = "Use a three-digit test CVV")
			@JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String cvv) {

		@Override
		public String toString() {
			return "Card[REDACTED]";
		}
	}
}
