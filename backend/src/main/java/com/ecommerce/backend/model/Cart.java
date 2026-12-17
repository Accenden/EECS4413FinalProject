package com.ecommerce.backend.model;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.ecommerce.backend.exception.CartItemNotFoundException;
import com.ecommerce.backend.exception.InvalidCartException;

public class Cart {

	public record Line(Item item, int quantity) {

		public Line {
			if (quantity <= 0) {
				throw new InvalidCartException("Quantity must be positive");
			}
		}

		public BigDecimal total() {
			return item.price().multiply(BigDecimal.valueOf(quantity));
		}
	}

	private final Map<UUID, Line> lines = new LinkedHashMap<>();

	public void add(Item item, int quantity) {
		Line addition = new Line(item, quantity);
		lines.merge(item.id(), addition, (current, added) -> {
			long combined = (long) current.quantity() + added.quantity();
			if (combined > Integer.MAX_VALUE) {
				throw new InvalidCartException("Combined quantity is too large");
			}
			return new Line(item, (int) combined);
		});
	}

	public void update(UUID itemId, int quantity) {
		Line current = lines.get(itemId);
		if (current == null) {
			throw new CartItemNotFoundException();
		}
		lines.put(itemId, new Line(current.item(), quantity));
	}

	public void remove(UUID itemId) {
		if (lines.remove(itemId) == null) {
			throw new CartItemNotFoundException();
		}
	}

	public List<Line> lines() {
		return List.copyOf(lines.values());
	}

	public long itemCount() {
		return lines.values().stream().mapToLong(Line::quantity).sum();
	}

	public BigDecimal subtotal() {
		return lines.values().stream().map(Line::total).reduce(BigDecimal.ZERO, BigDecimal::add);
	}

	public Map<UUID, Integer> quantities() {
		Map<UUID, Integer> quantities = new LinkedHashMap<>();
		lines.forEach((id, line) -> quantities.put(id, line.quantity()));
		return quantities;
	}
}
