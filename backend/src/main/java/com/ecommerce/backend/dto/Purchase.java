package com.ecommerce.backend.dto;

import java.util.List;

import com.ecommerce.backend.model.ShippingAddress;

public record Purchase(Sale sale, ShippingAddress shipping, List<SaleDetails.Line> items) {

	// Only administrators should see staff identities from the order history.
	public static Purchase from(SaleDetails details) {
		return new Purchase(details.sale(), details.shipping(), details.items());
	}
}
