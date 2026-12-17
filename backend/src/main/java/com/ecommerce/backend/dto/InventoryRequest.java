package com.ecommerce.backend.dto;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import com.ecommerce.backend.model.Drink;
import com.ecommerce.backend.model.Item;

public record InventoryRequest(
		@NotBlank @Size(max = 200) String name,
		@NotBlank @Size(max = 100) String category,
		@NotBlank @Size(max = 100) String brand,
		@NotBlank @Size(max = 100) String model,
		@NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal price,
		@NotBlank @Size(max = 5000) String description,
		@NotNull @PositiveOrZero Integer stock,
		Boolean active, @Valid Drink drink) {

	@AssertTrue(message = "Original price must exceed the sale price")
	public boolean isDiscountValid() {
		return drink == null || drink.originalPriceCents() == null || price == null
				|| BigDecimal.valueOf(drink.originalPriceCents(), 2).compareTo(price) > 0;
	}

	public Item toItem(UUID id) {
		return new Item(id, name.strip(), category.strip(), brand.strip(), model.strip(),
				price, description.strip(), stock, active == null || active, drink);
	}
}
