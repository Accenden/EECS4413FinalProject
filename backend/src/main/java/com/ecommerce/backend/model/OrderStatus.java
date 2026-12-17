package com.ecommerce.backend.model;

public enum OrderStatus {
	PLACED, SHIPPED, DELIVERED, CANCELLED;

	public boolean canChangeTo(OrderStatus next) {
		return switch (this) {
			case PLACED -> next == SHIPPED || next == CANCELLED;
			case SHIPPED -> next == DELIVERED;
			case DELIVERED, CANCELLED -> false;
		};
	}
}
