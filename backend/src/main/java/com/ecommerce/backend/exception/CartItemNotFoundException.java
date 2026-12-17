package com.ecommerce.backend.exception;

public class CartItemNotFoundException extends RuntimeException {

	public CartItemNotFoundException() {
		super("Item is not in the cart");
	}
}
