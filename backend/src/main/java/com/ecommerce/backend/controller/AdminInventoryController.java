package com.ecommerce.backend.controller;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.dto.InventoryRequest;
import com.ecommerce.backend.dto.InventoryResponse;
import com.ecommerce.backend.dto.StockChange;
import com.ecommerce.backend.service.InventoryService;

@RestController
@RequestMapping("/api/admin/inventory")
public class AdminInventoryController {

	private final InventoryService inventory;

	public AdminInventoryController(InventoryService inventory) {
		this.inventory = inventory;
	}

	@GetMapping
	public List<InventoryResponse> list() {
		return inventory.list().stream().map(InventoryResponse::from).toList();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public InventoryResponse create(@Valid @RequestBody InventoryRequest request) {
		return InventoryResponse.from(inventory.create(request));
	}

	@PutMapping("/{id}")
	public InventoryResponse update(@PathVariable UUID id, @Valid @RequestBody InventoryRequest request) {
		return InventoryResponse.from(inventory.update(id, request));
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void archive(@PathVariable UUID id) {
		inventory.archive(id);
	}

	@GetMapping("/{id}/history")
	public List<StockChange> history(@PathVariable UUID id) {
		return inventory.history(id);
	}
}
