package com.ecommerce.backend.exception;

public class PaymentDeclinedException extends RuntimeException {

	public PaymentDeclinedException() {
		super("Credit Card Authorization Failed.");
	}
}
