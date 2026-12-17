package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.util.UUID;

import com.ecommerce.backend.model.Drink;
import com.ecommerce.backend.model.Item;

public record ItemDetails(UUID id, String name, String category, String brand, String model,
		BigDecimal price, String description, int stock, String imageUrl, Drink drink) {

	public static ItemDetails from(Item item) {
		return new ItemDetails(item.id(), item.name(), item.category(), item.brand(), item.model(),
				item.price(), item.description(), item.stock(), ProductImage.forItem(item), item.drink());
	}
}
