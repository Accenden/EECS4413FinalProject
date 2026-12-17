package com.ecommerce.backend.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.dto.ItemDetails;
import com.ecommerce.backend.dto.ItemSummary;
import com.ecommerce.backend.model.ItemQuery;
import com.ecommerce.backend.service.ItemService;

@RestController
@RequestMapping("/api/items")
public class ItemController {

	private final ItemService itemService;

	public ItemController(ItemService itemService) {
		this.itemService = itemService;
	}

	@GetMapping
	public List<ItemSummary> listItems(
			@RequestParam(defaultValue = "") List<String> category,
			@RequestParam(defaultValue = "") List<String> brand,
			@RequestParam(defaultValue = "") List<String> model,
			@RequestParam(defaultValue = "") String search,
			@RequestParam(defaultValue = "") String q,
			@RequestParam(defaultValue = "NAME") ItemQuery.Sort sort,
			@RequestParam(defaultValue = "ASC") ItemQuery.Direction direction) {
		return itemService.listItems(new ItemQuery(category, brand, model, sort, direction,
				(search.isBlank() ? q : search).strip()));
	}

	@GetMapping("/{id}")
	public ItemDetails getItem(@PathVariable UUID id) {
		return itemService.getItem(id);
	}
}
