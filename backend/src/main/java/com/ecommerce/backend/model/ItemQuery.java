package com.ecommerce.backend.model;

import java.util.List;

public record ItemQuery(List<String> categories, List<String> brands, List<String> models,
		Sort sort, Direction direction, String search) {

	public enum Sort { NAME, PRICE }

	public enum Direction { ASC, DESC }

	public ItemQuery {
		categories = clean(categories);
		brands = clean(brands);
		models = clean(models);
	}

	private static List<String> clean(List<String> values) {
		return values.stream().map(String::strip).filter(value -> !value.isEmpty()).toList();
	}
}
