package com.ecommerce.backend.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record Order(UUID id, UUID userId, ShippingAddress shipping, List<Cart.Line> lines,
		BigDecimal total, Instant createdAt) {

	public static Order from(UUID userId, ShippingAddress shipping, Cart cart) {
		return new Order(UUID.randomUUID(), userId, shipping, cart.lines(), cart.subtotal(), Instant.now());
	}
}
