package com.ecommerce.backend.service;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.dao.SalesDAO;
import com.ecommerce.backend.dto.Purchase;
import com.ecommerce.backend.dto.Sale;
import com.ecommerce.backend.dto.SaleDetails;
import com.ecommerce.backend.exception.InvalidDateRangeException;
import com.ecommerce.backend.exception.RecordNotFoundException;
import com.ecommerce.backend.exception.StoreConflictException;
import com.ecommerce.backend.model.OrderStatus;

@Service
public class SalesService {

	private final SalesDAO sales;
	private final InventoryService inventory;
	private final AuthService auth;

	public SalesService(SalesDAO sales, InventoryService inventory, AuthService auth) {
		this.auth = auth;
		this.sales = sales;
		this.inventory = inventory;
	}

	public List<Sale> list(OrderStatus status, UUID userId, UUID productId, LocalDate from, LocalDate to) {
		if (from != null && to != null && from.isAfter(to)) {
			throw new InvalidDateRangeException();
		}
		return sales.findAll(status, userId, productId,
				from == null ? null : from.atStartOfDay().toInstant(ZoneOffset.UTC),
				to == null ? null : to.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC));
	}

	public List<Sale> customerOrders(String username) {
		return sales.findAll(null, auth.getCurrentUser(username).id(), null, null, null);
	}

	@Transactional(readOnly = true)
	public Purchase customerDetails(UUID id, String username) {
		return sales.findById(id, auth.getCurrentUser(username).id())
				.map(Purchase::from)
				.orElseThrow(() -> new RecordNotFoundException("Order not found"));
	}

	@Transactional(readOnly = true)
	public SaleDetails details(UUID id) {
		return sales.findById(id, null).orElseThrow(() -> new RecordNotFoundException("Order not found"));
	}

	@Transactional
	public SaleDetails changeStatus(UUID id, OrderStatus status, String actor) {
		SaleDetails order = details(id);
		Sale sale = order.sale();
		if (!sale.status().canChangeTo(status) || !sales.changeStatus(sale, status, actor)) {
			throw new StoreConflictException("Order cannot move to " + status);
		}
		if (status == OrderStatus.CANCELLED && sale.stockDeducted()) {
			order.items().forEach(line -> inventory.restore(line.itemId(), line.quantity()));
		}
		return details(id);
	}
}
