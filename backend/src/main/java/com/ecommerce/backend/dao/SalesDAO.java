package com.ecommerce.backend.dao;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.ecommerce.backend.dto.Sale;
import com.ecommerce.backend.dto.SaleDetails;
import com.ecommerce.backend.model.OrderStatus;

public interface SalesDAO {

	List<Sale> findAll(OrderStatus status, UUID userId, UUID productId, Instant start, Instant endExclusive);

	Optional<SaleDetails> findById(UUID id, UUID owner);

	boolean changeStatus(Sale sale, OrderStatus next, String actor);
}
