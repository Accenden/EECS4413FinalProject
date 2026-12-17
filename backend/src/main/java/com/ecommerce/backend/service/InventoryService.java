package com.ecommerce.backend.service;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.ecommerce.backend.dao.ItemDAO;
import com.ecommerce.backend.dto.InventoryRequest;
import com.ecommerce.backend.dto.StockChange;
import com.ecommerce.backend.exception.ItemNotFoundException;
import com.ecommerce.backend.exception.StoreConflictException;
import com.ecommerce.backend.model.Cart;
import com.ecommerce.backend.model.Item;

@Service
public class InventoryService {

	private final ItemDAO items;

	public InventoryService(ItemDAO items) {
		this.items = items;
	}

	public List<Item> list() {
		return items.inventory();
	}

	public Item create(InventoryRequest request) {
		Item item = request.toItem(UUID.randomUUID());
		items.insert(item);
		return item;
	}

	public Item update(UUID id, InventoryRequest request) {
		Item item = request.toItem(id);
		if (!items.update(item)) {
			throw new ItemNotFoundException();
		}
		return item;
	}

	public void archive(UUID id) {
		if (!items.archive(id)) {
			throw new ItemNotFoundException();
		}
	}

	void deduct(List<Cart.Line> lines) {
		// Acquire row locks in a consistent order across checkouts and cancellations.
		for (var line : lines.stream().sorted(Comparator.comparing(l -> l.item().id().toString())).toList()) {
			if (!items.deductStock(line.item(), line.quantity())) {
				throw new StoreConflictException("Stock or price changed for " + line.item().name());
			}
		}
	}

	void restore(UUID id, int quantity) {
		if (!items.restoreStock(id, quantity)) {
			throw new StoreConflictException("Cannot restore stock for item " + id);
		}
	}

	public List<StockChange> history(UUID id) {
		var history = items.history(id);
		// Every item has a baseline entry, even if it has since been archived.
		if (history.isEmpty()) {
			throw new ItemNotFoundException();
		}
		return history;
	}
}
