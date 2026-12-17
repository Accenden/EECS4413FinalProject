package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.ecommerce.backend.model.OrderStatus;
import com.ecommerce.backend.model.ShippingAddress;

public record SaleDetails(Sale sale, ShippingAddress shipping, List<Line> items, List<Change> history) {

	public record Line(UUID itemId, String name, String brand, String model, int quantity, BigDecimal unitPrice) {}

	public record Change(OrderStatus status, String changedBy, Instant changedAt) {}
}
