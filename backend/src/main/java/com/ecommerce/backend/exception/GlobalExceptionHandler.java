package com.ecommerce.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.ecommerce.backend.dto.ApiError;

@RestControllerAdvice
public class GlobalExceptionHandler {

	@ExceptionHandler({ItemNotFoundException.class, CartItemNotFoundException.class, RecordNotFoundException.class})
	@ResponseStatus(HttpStatus.NOT_FOUND)
	public ApiError itemNotFound(RuntimeException exception) {
		return new ApiError(exception.getMessage());
	}

	@ExceptionHandler({InvalidCartException.class, InvalidPaymentException.class, InvalidDateRangeException.class})
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public ApiError invalidRequest(RuntimeException exception) {
		return new ApiError(exception.getMessage());
	}

	@ExceptionHandler(PaymentDeclinedException.class)
	@ResponseStatus(HttpStatus.PAYMENT_REQUIRED)
	public ApiError paymentDeclined(PaymentDeclinedException exception) {
		return new ApiError(exception.getMessage());
	}

	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public ApiError invalidParameter(MethodArgumentTypeMismatchException exception) {
		return new ApiError("Invalid " + exception.getName());
	}

	@ExceptionHandler({UsernameAlreadyExistsException.class, DuplicateCheckoutException.class, StoreConflictException.class})
	@ResponseStatus(HttpStatus.CONFLICT)
	public ApiError conflict(RuntimeException exception) {
		return new ApiError(exception.getMessage());
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public ApiError validationFailed(MethodArgumentNotValidException exception) {
		// Only return validation messages. Rejected field values can contain passwords.
		var error = exception.getBindingResult().getFieldError();
		return new ApiError(error == null ? "Invalid request" : error.getDefaultMessage());
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public ApiError invalidBody() {
		return new ApiError("Invalid request body");
	}

	@ExceptionHandler(UsernameNotFoundException.class)
	@ResponseStatus(HttpStatus.UNAUTHORIZED)
	public ApiError missingAccount() {
		return new ApiError("Authentication required");
	}
}
