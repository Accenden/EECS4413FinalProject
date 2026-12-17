package com.ecommerce.backend.service;

import java.time.YearMonth;
import java.time.ZoneOffset;

import org.springframework.stereotype.Service;

import com.ecommerce.backend.dto.CheckoutRequest;
import com.ecommerce.backend.dto.CustomerProfile;
import com.ecommerce.backend.exception.InvalidPaymentException;
import com.ecommerce.backend.exception.PaymentDeclinedException;

@Service
public class SimulatedPaymentService {

	public void authorizeSaved(CustomerProfile.SavedPayment payment) {
		if (payment == null) {
			throw new InvalidPaymentException("No payment method saved");
		}
		checkExpiry(payment.expiryYear(), payment.expiryMonth());
		if (payment.token() == CustomerProfile.Token.TEST_DECLINE) {
			throw new PaymentDeclinedException();
		}
	}

	private void checkExpiry(int year, int month) {
		if (YearMonth.of(year, month).isBefore(YearMonth.now(ZoneOffset.UTC))) {
			throw new InvalidPaymentException("Test card has expired");
		}
	}

	public void authorize(CheckoutRequest.Card card) {
		// Accept only the two test numbers. No card data goes to a payment network.
		checkExpiry(card.expiryYear(), card.expiryMonth());
		switch (card.number()) {
			case "4242424242424242" -> { return; }
			case "4000000000000002" -> throw new PaymentDeclinedException();
			default -> throw new InvalidPaymentException("Use a supported test card number");
		}
	}
}
