package com.ecommerce.backend.exception;

public class DuplicateCheckoutException extends RuntimeException {

	public DuplicateCheckoutException() {
		super("This checkout has already been completed");
	}
}
