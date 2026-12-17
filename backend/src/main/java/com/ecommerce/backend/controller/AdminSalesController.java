package com.ecommerce.backend.controller;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.dto.Sale;
import com.ecommerce.backend.dto.SaleDetails;
import com.ecommerce.backend.model.OrderStatus;
import com.ecommerce.backend.service.SalesService;

@RestController
@RequestMapping("/api/admin/sales")
public class AdminSalesController {

	public record StatusRequest(@NotNull(message = "Status is required") OrderStatus status) {}

	private final SalesService sales;

	public AdminSalesController(SalesService sales) {
		this.sales = sales;
	}

	@GetMapping
	public List<Sale> list(@RequestParam(required = false) OrderStatus status,
			@RequestParam(required = false) UUID userId,
			@RequestParam(required = false) UUID productId,
			@RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
		return sales.list(status, userId, productId, from, to);
	}

	@GetMapping("/{id}")
	public SaleDetails details(@PathVariable UUID id) {
		return sales.details(id);
	}

	@PatchMapping("/{id}")
	public SaleDetails update(Principal principal, @PathVariable UUID id, @Valid @RequestBody StatusRequest request) {
		return sales.changeStatus(id, request.status(), principal.getName());
	}
}
