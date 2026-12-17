package com.ecommerce.backend.dto;

import java.util.Locale;

import com.ecommerce.backend.model.Item;

final class ProductImage {

	private ProductImage() {}

	static String forItem(Item item) {
		if (item.drink() != null && item.drink().image() != null) {
			return item.drink().image();
		}
		String asset = switch (item.category().toLowerCase(Locale.ROOT)) {
			case "classic" -> "classic";
			case "zero sugar" -> "zero-sugar";
			case "juice" -> "juice";
			default -> "box";
		};
		return "/api/images/" + asset + ".svg";
	}
}
