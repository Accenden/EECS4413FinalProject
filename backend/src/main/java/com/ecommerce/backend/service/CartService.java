package com.ecommerce.backend.service;

import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.ecommerce.backend.dao.CartDAO;
import com.ecommerce.backend.dao.ItemDAO;
import com.ecommerce.backend.dto.CartResponse;
import com.ecommerce.backend.exception.InvalidCartException;
import com.ecommerce.backend.exception.ItemNotFoundException;
import com.ecommerce.backend.model.Cart;

@Service
public class CartService {

	private final CartDAO carts;
	private final ItemDAO items;

	public CartService(CartDAO carts, ItemDAO items) {
		this.carts = carts;
		this.items = items;
	}

	public CartResponse getCart() {
		return CartResponse.from(loadCart());
	}

	public CartResponse add(UUID itemId, int quantity) {
		Cart cart = loadCart();
		cart.add(items.findById(itemId).orElseThrow(ItemNotFoundException::new), quantity);
		return save(cart);
	}

	public CartResponse update(UUID itemId, int quantity) {
		Cart cart = loadCart();
		cart.update(itemId, quantity);
		return save(cart);
	}

	public CartResponse remove(UUID itemId) {
		Cart cart = loadCart();
		cart.remove(itemId);
		return save(cart);
	}

	private Cart loadCart() {
		return loadCart(carts.load());
	}

	Cart cartForCheckout() {
		var quantities = carts.load();
		if (quantities.isEmpty()) {
			throw new InvalidCartException("Cart is empty");
		}
		Cart cart = loadCart(quantities);
		// Do not silently purchase a partial cart when a product is no longer available.
		if (cart.lines().size() != quantities.size()) {
			throw new InvalidCartException("Cart contains invalid or unavailable items");
		}
		return cart;
	}

	public void clear() {
		carts.save(Map.of());
	}

	private Cart loadCart(Map<UUID, Integer> quantities) {
		// Ignore invalid quantities and discontinued items from the browser.
		// Only the catalogue supplies product names and prices.
		Cart cart = new Cart();
		quantities.forEach((id, quantity) -> {
			if (quantity != null && quantity > 0) {
				items.findById(id).ifPresent(item -> cart.add(item, quantity));
			}
		});
		return cart;
	}

	private CartResponse save(Cart cart) {
		carts.save(cart.quantities());
		return CartResponse.from(cart);
	}
}
