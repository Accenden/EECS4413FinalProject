package com.ecommerce.backend.dao;

import java.util.UUID;

import com.ecommerce.backend.model.Order;

public interface OrderDAO {

	void save(Order order, UUID idempotencyKey);
}
