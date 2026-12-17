package com.ecommerce.backend.service;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.dao.OrderDAO;
import com.ecommerce.backend.dto.CheckoutRequest;
import com.ecommerce.backend.dto.CheckoutResponse;
import com.ecommerce.backend.exception.InvalidCartException;
import com.ecommerce.backend.model.Order;

@Service
public class CheckoutService {

	private final ProfileService profiles;
	private final AuthService auth;
	private final CartService carts;
	private final SimulatedPaymentService payments;
	private final OrderDAO orders;
	private final InventoryService inventory;

	public CheckoutService(AuthService auth, CartService carts, SimulatedPaymentService payments,
			OrderDAO orders, InventoryService inventory, ProfileService profiles) {
		this.profiles = profiles;
		this.auth = auth;
		this.carts = carts;
		this.payments = payments;
		this.orders = orders;
		this.inventory = inventory;
	}

	@Transactional
	public CheckoutResponse checkout(String username, CheckoutRequest request, UUID idempotencyKey) {
		var account = auth.getCurrentUser(username);
		var cart = carts.cartForCheckout();
		// Read the profile once so both saved choices use the same version.
		var profile = request.useSavedShipping() || request.useSavedPayment() ? profiles.get(account.id()) : null;
		var shipping = request.useSavedShipping() ? profile.shipping() : request.shipping();
		if (shipping == null) {
			throw new InvalidCartException("No shipping address saved");
		}
		if (request.useSavedPayment()) {
			payments.authorizeSaved(profile.payment());
		} else {
			payments.authorize(request.card());
		}
		var order = Order.from(account.id(), shipping, cart);
		orders.save(order, idempotencyKey);
		inventory.deduct(order.lines());
		return CheckoutResponse.from(order);
	}
}
