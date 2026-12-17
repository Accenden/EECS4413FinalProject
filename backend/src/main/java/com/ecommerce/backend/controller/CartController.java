package com.ecommerce.backend.controller;

import java.util.UUID;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.dto.AddCartItemRequest;
import com.ecommerce.backend.dto.CartResponse;
import com.ecommerce.backend.dto.UpdateCartItemRequest;
import com.ecommerce.backend.service.CartService;

@RestController
@RequestMapping("/api/cart")
public class CartController {

	private final CartService cartService;

	public CartController(CartService cartService) {
		this.cartService = cartService;
	}

	@GetMapping
	public CartResponse getCart() {
		return cartService.getCart();
	}

	@PostMapping("/items")
	public CartResponse add(@Valid @RequestBody AddCartItemRequest request) {
		return cartService.add(request.itemId(), request.quantity());
	}

	@PutMapping("/items/{itemId}")
	public CartResponse update(@PathVariable UUID itemId, @Valid @RequestBody UpdateCartItemRequest request) {
		return cartService.update(itemId, request.quantity());
	}

	@DeleteMapping("/items/{itemId}")
	public CartResponse remove(@PathVariable UUID itemId) {
		return cartService.remove(itemId);
	}
}
