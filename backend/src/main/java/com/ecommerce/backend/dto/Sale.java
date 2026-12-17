package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonIgnore;

import com.ecommerce.backend.model.OrderStatus;

public record Sale(UUID id, UUID userId, String username, Instant createdAt,
		BigDecimal total, String paymentStatus, OrderStatus status, @JsonIgnore boolean stockDeducted) {
}
