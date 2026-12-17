package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.util.UUID;

import com.ecommerce.backend.model.Drink;
import com.ecommerce.backend.model.Item;

public record InventoryResponse(UUID id, String name, String category, String brand, String model,
		BigDecimal price, String description, int stock, boolean active, String imageUrl, Drink drink) {

	public static InventoryResponse from(Item item) {
		return new InventoryResponse(item.id(), item.name(), item.category(), item.brand(), item.model(),
				item.price(), item.description(), item.stock(), item.active(), ProductImage.forItem(item), item.drink());
	}
}
