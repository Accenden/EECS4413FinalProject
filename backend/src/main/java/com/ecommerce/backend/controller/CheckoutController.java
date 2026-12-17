package com.ecommerce.backend.controller;

import java.security.Principal;
import java.util.UUID;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.dto.CheckoutRequest;
import com.ecommerce.backend.dto.CheckoutResponse;
import com.ecommerce.backend.service.CartService;
import com.ecommerce.backend.service.CheckoutService;

@RestController
public class CheckoutController {

	private final CheckoutService checkout;
	private final CartService carts;

	public CheckoutController(CheckoutService checkout, CartService carts) {
		this.checkout = checkout;
		this.carts = carts;
	}

	@PostMapping("/api/cart/checkout")
	@ResponseStatus(HttpStatus.CREATED)
	public CheckoutResponse checkout(Principal principal, @Valid @RequestBody CheckoutRequest request,
			@RequestHeader(name = "Idempotency-Key", required = false) UUID idempotencyKey) {
		CheckoutResponse receipt = checkout.checkout(principal.getName(), request, idempotencyKey);
		// Clear the browser cookie only after the order transaction commits.
		carts.clear();
		return receipt;
	}
}
