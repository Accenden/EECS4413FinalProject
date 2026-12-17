package com.ecommerce.backend.dao;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.ecommerce.backend.dto.StockChange;
import com.ecommerce.backend.model.Item;
import com.ecommerce.backend.model.ItemQuery;

public interface ItemDAO {

	List<Item> findAll(ItemQuery query);

	Optional<Item> findById(UUID id);

	List<Item> inventory();

	void insert(Item item);

	boolean update(Item item);

	boolean archive(UUID id);

	boolean deductStock(Item item, int quantity);

	boolean restoreStock(UUID id, int quantity);

	List<StockChange> history(UUID id);
}
