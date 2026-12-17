package com.ecommerce.backend.controller;

import java.nio.charset.StandardCharsets;
import java.time.YearMonth;
import java.util.Base64;
import java.util.UUID;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.TestDatabase;
import com.ecommerce.backend.dao.UserDAO;
import com.ecommerce.backend.dto.CheckoutRequest;
import com.ecommerce.backend.model.User;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabase.class)
class CheckoutControllerTests {

	private static final String PATH = "/api/cart/checkout";
	private static final String WATERMELON = "44130700-0000-4000-8000-000000000003";
	private static final String ULTRA_WHITE = "44130700-0000-4000-8000-000000000002";
	private static final String APPROVED = "4242424242424242";
	private static final String REQUEST = """
			{
			  "shipping": {"recipientName":"Test Recipient","addressLine1":"10 Example Road",
			    "city":"Toronto","region":"ON","postalCode":"M3J 1P3","country":"Canada"},
			  "card": {"cardholderName":"Test Cardholder","number":"%s",
			    "expiryMonth":12,"expiryYear":%d,"cvv":"837"}
			}
			""".formatted(APPROVED, YearMonth.now().getYear() + 2);

	@Autowired MockMvc mvc;
	@Autowired JdbcClient jdbc;
	@Autowired JsonMapper mapper;
	@Autowired UserDAO users;

	private User buyer;
	private Cookie cart;

	@BeforeEach
	void setUp() throws Exception {
		buyer = users.save(new User(UUID.randomUUID().toString().substring(0, 12), "test-hash"));
		cart = mvc.perform(post("/api/cart/items").with(csrf()).contentType(MediaType.APPLICATION_JSON)
						.content("{\"itemId\":\"" + WATERMELON + "\",\"quantity\":2}"))
				.andExpect(status().isOk()).andReturn().getResponse().getCookie("cart");
	}

	private ResultActions checkout(String body) throws Exception {
		return mvc.perform(post(PATH).with(user(buyer.getUsername())).with(csrf()).cookie(cart)
				.contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private int orderCount() {
		return jdbc.sql("SELECT count(*) FROM orders WHERE user_id = ?")
				.param(buyer.getId()).query(Integer.class).single();
	}

	@Test
	void purchasesGuestCartAtCataloguePricesAndPersistsShippingAndLines() throws Exception {
		cart = mvc.perform(post("/api/cart/items").with(csrf()).cookie(cart)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"itemId\":\"" + ULTRA_WHITE + "\",\"quantity\":1}"))
				.andExpect(status().isOk()).andReturn().getResponse().getCookie("cart");
		String receipt = checkout(REQUEST.replaceFirst("\\{", "{\"total\":0.01,\"userId\":\"ignored\","))
				.andExpect(status().isCreated())
				.andExpect(cookie().maxAge("cart", 0))
				.andExpect(jsonPath("$.total").value(11.07))
				.andExpect(jsonPath("$.paymentStatus").value("SIMULATED_APPROVED"))
				.andReturn().getResponse().getContentAsString();

		assertThat(receipt).doesNotContain(APPROVED, "cvv", "Cardholder", "Example Road");
		UUID id = UUID.fromString(mapper.readTree(receipt).get("orderId").asString());
		var order = jdbc.sql("SELECT * FROM orders WHERE id = ?").param(id).query().singleRow();
		assertThat(order).containsEntry("user_id", buyer.getId()).containsEntry("recipient_name", "Test Recipient")
				.containsEntry("address_line_1", "10 Example Road").containsEntry("postal_code", "M3J 1P3");
		assertThat(order.toString()).doesNotContain(APPROVED, "Cardholder", "cvv");
		assertThat(jdbc.sql("SELECT count(*) FROM order_items WHERE order_id = ?")
				.param(id).query(Integer.class).single()).isEqualTo(2);
		assertThat(jdbc.sql("SELECT sum(unit_price * quantity) FROM order_items WHERE order_id = ?")
				.param(id).query(java.math.BigDecimal.class).single()).isEqualByComparingTo("11.07");
	}

	@Test
	void guestAndMissingCsrfCannotPurchase() throws Exception {
		mvc.perform(post(PATH).with(csrf()).cookie(cart).contentType(MediaType.APPLICATION_JSON).content(REQUEST))
				.andExpect(status().isUnauthorized()).andExpect(cookie().doesNotExist("cart"));
		mvc.perform(post(PATH).with(user(buyer.getUsername())).cookie(cart)
						.contentType(MediaType.APPLICATION_JSON).content(REQUEST))
				.andExpect(status().isForbidden()).andExpect(cookie().doesNotExist("cart"));
		assertThat(orderCount()).isZero();
	}

	@Test
	void rejectsEmptyAndPartiallyUnavailableCarts() throws Exception {
		mvc.perform(post(PATH).with(user(buyer.getUsername())).with(csrf())
						.contentType(MediaType.APPLICATION_JSON).content(REQUEST))
				.andExpect(status().isBadRequest());
		String partial = "{\"" + WATERMELON + "\":1,\"00000000-0000-0000-0000-000000000000\":1}";
		cart = new Cookie("cart", Base64.getUrlEncoder().encodeToString(partial.getBytes(StandardCharsets.UTF_8)));
		checkout(REQUEST).andExpect(status().isBadRequest()).andExpect(cookie().doesNotExist("cart"));
		assertThat(orderCount()).isZero();
	}

	@ParameterizedTest
	@ValueSource(strings = {"Test Recipient", "10 Example Road", "Toronto", "M3J 1P3", "Canada",
			"Test Cardholder", APPROVED, "837"})
	void blankRequiredFieldsLeaveCartAndDatabaseUnchanged(String value) throws Exception {
		checkout(REQUEST.replace(value, " ")).andExpect(status().isBadRequest())
				.andExpect(content().string(not(containsString(APPROVED))))
				.andExpect(cookie().doesNotExist("cart"));
		assertThat(orderCount()).isZero();
	}

	@Test
	void rejectsExpiredUnsupportedAndDeclinedCards() throws Exception {
		checkout(REQUEST.replaceAll("\"expiryYear\":[0-9]+", "\"expiryYear\":2000")).andExpect(status().isBadRequest());
		checkout(REQUEST.replace(APPROVED, "0000000000000000")).andExpect(status().isBadRequest());
		checkout(REQUEST.replace(APPROVED, "4000000000000002"))
				.andExpect(status().isPaymentRequired())
				.andExpect(content().string(not(containsString("4000000000000002"))))
				.andExpect(cookie().doesNotExist("cart"));
		assertThat(orderCount()).isZero();
	}

	@Test
	void insufficientStockRollsBackTheEntireOrderAndPreservesCart() throws Exception {
		int before = jdbc.sql("SELECT stock FROM items WHERE id = ?")
				.param(UUID.fromString(ULTRA_WHITE)).query(Integer.class).single();
		String lines = "{\"%s\":1,\"%s\":2147483647}".formatted(ULTRA_WHITE, WATERMELON);
		cart = new Cookie("cart", Base64.getUrlEncoder().encodeToString(lines.getBytes(StandardCharsets.UTF_8)));

		checkout(REQUEST).andExpect(status().isConflict()).andExpect(cookie().doesNotExist("cart"));
		assertThat(orderCount()).isZero();
		assertThat(jdbc.sql("SELECT stock FROM items WHERE id = ?")
				.param(UUID.fromString(ULTRA_WHITE)).query(Integer.class).single()).isEqualTo(before);
	}

	@Test
	void duplicateCheckoutKeyDoesNotCreateAnotherOrder() throws Exception {
		UUID key = UUID.randomUUID();
		for (int expected : new int[] {201, 409}) {
			mvc.perform(post(PATH).with(user(buyer.getUsername())).with(csrf()).cookie(cart)
							.header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(REQUEST))
					.andExpect(status().is(expected));
		}
		assertThat(orderCount()).isEqualTo(1);
	}

	@Test
	void requestDoesNotExposeSensitiveDetailsInLogsOrJson() {
		var request = mapper.readValue(REQUEST, CheckoutRequest.class);
		assertThat(request.toString()).doesNotContain(APPROVED, "837", "Example Road", "Cardholder");
		assertThat(mapper.writeValueAsString(request)).doesNotContain(APPROVED, "837", "Cardholder");
	}
}
