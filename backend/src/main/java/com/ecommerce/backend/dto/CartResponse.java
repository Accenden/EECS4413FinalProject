package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import com.ecommerce.backend.model.Cart;

public record CartResponse(List<Line> items, long itemCount, BigDecimal subtotal) {

	public record Line(UUID itemId, String name, BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {
	}

	public static CartResponse from(Cart cart) {
		var items = cart.lines().stream()
				.map(line -> new Line(line.item().id(), line.item().name(), line.item().price(),
						line.quantity(), line.total()))
				.toList();
		return new CartResponse(items, cart.itemCount(), cart.subtotal());
	}
}
