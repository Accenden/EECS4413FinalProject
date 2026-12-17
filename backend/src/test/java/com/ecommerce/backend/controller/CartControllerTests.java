package com.ecommerce.backend.controller;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.ecommerce.backend.TestDatabase;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabase.class)
class CartControllerTests {

	private static final String ULTRA_WHITE = "44130700-0000-4000-8000-000000000002";
	private static final String WATERMELON = "44130700-0000-4000-8000-000000000003";
	private static final String UNKNOWN = "00000000-0000-0000-0000-000000000000";
	private static final String ITEMS = "/api/cart/items";

	@Autowired
	private MockMvc mvc;

	private ResultActions add(String id, String quantity, Cookie... cookies) throws Exception {
		var request = post(ITEMS).with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"itemId":"%s","quantity":%s,"unitPrice":0.01}
						""".formatted(id, quantity));
		if (cookies.length > 0) {
			request.cookie(cookies);
		}
		return mvc.perform(request);
	}

	@Test
	void guestCartPersistsForSevenDaysWithoutAnAuthenticationSession() throws Exception {
		Cookie cart = add(ULTRA_WHITE, "2")
				.andExpect(status().isOk())
				.andExpect(cookie().maxAge("cart", 604800))
				.andExpect(cookie().httpOnly("cart", true))
				.andExpect(cookie().path("cart", "/api/cart"))
				.andExpect(jsonPath("$.items[0].unitPrice").value(3.49))
				.andExpect(jsonPath("$.items[0].lineTotal").value(6.98))
				.andReturn().getResponse().getCookie("cart");

		mvc.perform(get("/api/cart").cookie(cart))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(2))
				.andExpect(jsonPath("$.subtotal").value(6.98));
		mvc.perform(get("/api/cart"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items", hasSize(0)))
				.andExpect(jsonPath("$.subtotal").value(0));
	}

	@Test
	void repeatedAddsMergeAndEditsReplaceOnlyTheSelectedQuantity() throws Exception {
		Cookie cart = add(WATERMELON, "1").andReturn().getResponse().getCookie("cart");
		cart = add(WATERMELON, "2", cart).andExpect(status().isOk())
				.andExpect(jsonPath("$.items", hasSize(1)))
				.andExpect(jsonPath("$.items[0].quantity").value(3))
				.andReturn().getResponse().getCookie("cart");
		cart = add(ULTRA_WHITE, "2", cart).andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(5))
				.andExpect(jsonPath("$.subtotal").value(18.35))
				.andReturn().getResponse().getCookie("cart");
		cart = mvc.perform(put(ITEMS + "/" + WATERMELON).cookie(cart).with(csrf())
						.contentType(MediaType.APPLICATION_JSON).content("{\"quantity\":1}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(3))
				.andExpect(jsonPath("$.subtotal").value(10.77))
				.andReturn().getResponse().getCookie("cart");
		cart = mvc.perform(delete(ITEMS + "/" + WATERMELON).cookie(cart).with(csrf()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items", hasSize(1)))
				.andExpect(jsonPath("$.items[0].itemId").value(ULTRA_WHITE))
				.andExpect(jsonPath("$.subtotal").value(6.98))
				.andReturn().getResponse().getCookie("cart");
		mvc.perform(delete(ITEMS + "/" + ULTRA_WHITE).cookie(cart).with(csrf()))
				.andExpect(status().isOk())
				.andExpect(cookie().maxAge("cart", 0))
				.andExpect(jsonPath("$.items", hasSize(0)));
	}

	@ParameterizedTest
	@ValueSource(strings = {"0", "-1", "1.5", "null", "2147483648"})
	void invalidQuantitiesCannotChangeTheCart(String quantity) throws Exception {
		add(WATERMELON, quantity).andExpect(status().isBadRequest()).andExpect(cookie().doesNotExist("cart"));
		mvc.perform(put(ITEMS + "/" + WATERMELON).with(csrf()).contentType(MediaType.APPLICATION_JSON)
						.content("{\"quantity\":" + quantity + "}"))
				.andExpect(status().isBadRequest()).andExpect(cookie().doesNotExist("cart"));
	}

	@Test
	void repeatedAddsCannotOverflowTheQuantity() throws Exception {
		Cookie cart = add(WATERMELON, "2147483647").andReturn().getResponse().getCookie("cart");
		add(WATERMELON, "1", cart).andExpect(status().isBadRequest()).andExpect(cookie().doesNotExist("cart"));
	}

	@Test
	void unknownProductsAndMissingLinesReturnNotFound() throws Exception {
		add(UNKNOWN, "1").andExpect(status().isNotFound());
		mvc.perform(put(ITEMS + "/" + WATERMELON).with(csrf()).contentType(MediaType.APPLICATION_JSON)
						.content("{\"quantity\":1}"))
				.andExpect(status().isNotFound());
		mvc.perform(delete(ITEMS + "/" + WATERMELON).with(csrf())).andExpect(status().isNotFound());
	}

	@Test
	void cartWritesRequireCsrfProtection() throws Exception {
		mvc.perform(post(ITEMS)).andExpect(status().isForbidden());
		mvc.perform(put(ITEMS + "/" + WATERMELON)).andExpect(status().isForbidden());
		mvc.perform(delete(ITEMS + "/" + WATERMELON)).andExpect(status().isForbidden());
	}

	@Test
	void malformedCookiesAndInvalidEntriesDoNotBreakTheCart() throws Exception {
		mvc.perform(get("/api/cart").cookie(new Cookie("cart", "invalid!")))
				.andExpect(status().isOk()).andExpect(jsonPath("$.itemCount").value(0));
		String payload = "{\"%s\":-1,\"%s\":1,\"%s\":2}".formatted(WATERMELON, UNKNOWN, ULTRA_WHITE);
		String value = Base64.getUrlEncoder().encodeToString(payload.getBytes(StandardCharsets.UTF_8));
		mvc.perform(get("/api/cart").cookie(new Cookie("cart", value)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items", hasSize(1)))
				.andExpect(jsonPath("$.subtotal").value(6.98));
	}
}
