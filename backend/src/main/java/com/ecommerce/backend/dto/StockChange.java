package com.ecommerce.backend.dto;

import java.time.Instant;
import java.util.UUID;

public record StockChange(UUID itemId, Integer previousStock, int stock, boolean active, Instant changedAt) {}
