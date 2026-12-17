package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.util.UUID;

import com.ecommerce.backend.model.Drink;
import com.ecommerce.backend.model.Item;

public record ItemSummary(UUID id, String name, String category, String brand, String model,
		BigDecimal price, int stock, String imageUrl, Drink drink) {

	public static ItemSummary from(Item item) {
		return new ItemSummary(item.id(), item.name(), item.category(), item.brand(), item.model(),
				item.price(), item.stock(), ProductImage.forItem(item), item.drink());
	}
}
