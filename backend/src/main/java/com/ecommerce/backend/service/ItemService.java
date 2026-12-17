package com.ecommerce.backend.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.ecommerce.backend.dao.ItemDAO;
import com.ecommerce.backend.dto.ItemDetails;
import com.ecommerce.backend.dto.ItemSummary;
import com.ecommerce.backend.exception.ItemNotFoundException;
import com.ecommerce.backend.model.ItemQuery;

@Service
public class ItemService {

	private final ItemDAO items;

	public ItemService(ItemDAO items) {
		this.items = items;
	}

	public List<ItemSummary> listItems(ItemQuery query) {
		return items.findAll(query).stream().map(ItemSummary::from).toList();
	}

	public ItemDetails getItem(UUID id) {
		return items.findById(id).map(ItemDetails::from).orElseThrow(ItemNotFoundException::new);
	}
}
