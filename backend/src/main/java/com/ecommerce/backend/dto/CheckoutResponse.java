package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.ecommerce.backend.model.Order;
import com.ecommerce.backend.model.OrderStatus;

public record CheckoutResponse(UUID orderId, Instant createdAt, BigDecimal total, String paymentStatus,
		OrderStatus status, List<SaleDetails.Line> items) {

	public static CheckoutResponse from(Order order) {
		return new CheckoutResponse(order.id(), order.createdAt(), order.total(), "SIMULATED_APPROVED",
				OrderStatus.PLACED, order.lines().stream().map(line -> {
					var item = line.item();
					return new SaleDetails.Line(item.id(), item.name(), item.brand(), item.model(),
							line.quantity(), item.price());
				}).toList());
	}
}
