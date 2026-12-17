package com.ecommerce.backend.model;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record Drink(
		@NotBlank @Size(max = 100) String flavour,
		@Positive Integer sizeMl,
		@PositiveOrZero Integer caffeineMg,
		@PositiveOrZero Double sugarG,
		@PositiveOrZero Integer calories,
		@PositiveOrZero Integer sodiumMg,
		@Size(max = 100) String nutritionMarket,
		@Pattern(regexp = "sugar-free|regular|unverified") String sugarCategory,
		@Positive Long originalPriceCents,
		@Size(max = 500) @Pattern(regexp = "/images/[a-zA-Z0-9_./-]+|https://.+") String image,
		LocalDate addedAt, Boolean featured, Boolean bestseller,
		@Size(max = 30) List<@NotBlank @Size(max = 100) String> keywords) {

	public Drink {
		featured = Boolean.TRUE.equals(featured);
		bestseller = Boolean.TRUE.equals(bestseller);
	}
}
