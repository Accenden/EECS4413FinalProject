package com.ecommerce.backend.model;

import java.math.BigDecimal;
import java.util.UUID;

public record Item(UUID id, String name, String category, String brand, String model,
		BigDecimal price, String description, int stock, boolean active, Drink drink) {
}
