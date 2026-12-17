package com.ecommerce.backend.controller;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.dto.Purchase;
import com.ecommerce.backend.dto.Sale;
import com.ecommerce.backend.service.SalesService;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

	private final SalesService sales;

	public OrderController(SalesService sales) {
		this.sales = sales;
	}

	@GetMapping
	public List<Sale> list(Principal principal) {
		return sales.customerOrders(principal.getName());
	}

	@GetMapping("/{id}")
	public Purchase get(Principal principal, @PathVariable UUID id) {
		return sales.customerDetails(id, principal.getName());
	}
}
