package com.ecommerce.backend.exception;

public class InvalidDateRangeException extends RuntimeException {

	public InvalidDateRangeException() {
		super("Start date must be on or before end date");
	}
}
