package com.ecommerce.backend.controller;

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
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.TestDatabase;
import com.ecommerce.backend.dao.UserDAO;
import com.ecommerce.backend.model.User;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabase.class)
@Transactional
class AdminControllerTests {

	private static final String INVENTORY = "/api/admin/inventory";
	private static final String SALES = "/api/admin/sales";
	private static final String USERS = "/api/admin/users";
	private static final String PRODUCT = """
			{"name":"Peach Fizz 8-Pack","brand":"Orbit","model":"PF8","category":"Classic",
			 "price":35.50,"stock":8,"description":"Eight cans of peach energy drink"}
			""";

	@Autowired MockMvc mvc;
	@Autowired JdbcClient jdbc;
	@Autowired UserDAO users;
	@Autowired JsonMapper mapper;

	private User owner;
	private User customer;

	@BeforeEach
	void accounts() {
		owner = users.save(new User("store_owner", "hash"));
		customer = users.save(new User("shopper", "hash"));
		jdbc.sql("UPDATE users SET role = 'ADMIN' WHERE id = ?").param(owner.getId()).update();
	}

	@Test
	void defaultBackendConfigurationDoesNotSeedTheDemoLogin() {
		assertThat(users.findByUsername("admin")).isEmpty();
	}

	@ParameterizedTest
	@ValueSource(strings = {SALES, INVENTORY, USERS})
	void restrictedToActiveAdministrators(String path) throws Exception {
		mvc.perform(get(path)).andExpect(status().isUnauthorized());
		mvc.perform(get(path).with(user("shopper"))).andExpect(status().isForbidden());
		mvc.perform(get(path).with(user("shopper").roles("ADMIN"))).andExpect(status().isForbidden());
		mvc.perform(get(path).with(user("store_owner").roles("ADMIN"))).andExpect(status().isOk());
		jdbc.sql("UPDATE users SET enabled = false WHERE id = ?").param(owner.getId()).update();
		mvc.perform(get(path).with(user("store_owner").roles("ADMIN"))).andExpect(status().isForbidden());
	}

	private ResultActions change(String path, String body) throws Exception {
		return mvc.perform(patch(path).with(user("store_owner").roles("ADMIN")).with(csrf())
				.contentType(MediaType.APPLICATION_JSON).content(body));
	}

	@Test
	void accountsExposeNoPasswordAndAccessChangesApplyToExistingSessions() throws Exception {
		mvc.perform(get(USERS).with(user("store_owner").roles("ADMIN")))
				.andExpect(jsonPath("$[*].passwordHash").isEmpty());
		String path = USERS + "/" + customer.getId();
		change(USERS + "/" + owner.getId(), "{\"enabled\":false}").andExpect(status().isConflict());
		change(USERS + "/" + UUID.randomUUID(), "{\"enabled\":false}").andExpect(status().isNotFound());
		change(path, "{}").andExpect(status().isBadRequest());
		change(path, "{\"enabled\":false,\"role\":\"ADMIN\"}").andExpect(status().isOk())
				.andExpect(jsonPath("$.role").value("USER")).andExpect(jsonPath("$.enabled").value(false));
		mvc.perform(get("/api/auth/me").with(user("shopper"))).andExpect(status().isForbidden());
		change(path, "{\"enabled\":true}").andExpect(status().isOk());
		mvc.perform(get("/api/auth/me").with(user("shopper"))).andExpect(status().isOk());
	}

	@Test
	void adminWritesRequireCsrfAndAdminAccess() throws Exception {
		mvc.perform(post(INVENTORY).with(user("store_owner").roles("ADMIN"))
						.contentType(MediaType.APPLICATION_JSON).content(PRODUCT))
				.andExpect(status().isForbidden());
		mvc.perform(post(INVENTORY).with(user("shopper")).with(csrf())
						.contentType(MediaType.APPLICATION_JSON).content(PRODUCT))
				.andExpect(status().isForbidden());
	}

	@Test
	void inventoryChangesReachThePublicCatalogueAndArchiveKeepsTheRow() throws Exception {
		var admin = user("store_owner").roles("ADMIN");
		String body = mvc.perform(post(INVENTORY).with(admin).with(csrf())
						.contentType(MediaType.APPLICATION_JSON).content(PRODUCT))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		String id = mapper.readTree(body).get("id").asString();
		mvc.perform(put(INVENTORY + "/" + id).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
						.content(PRODUCT.replace("35.50", "29.95").replace(":8", ":4")))
				.andExpect(status().isOk());
		mvc.perform(get("/api/items/" + id)).andExpect(jsonPath("$.price").value(29.95))
				.andExpect(jsonPath("$.stock").value(4));
		mvc.perform(delete(INVENTORY + "/" + id).with(admin).with(csrf())).andExpect(status().isNoContent());
		mvc.perform(get("/api/items/" + id)).andExpect(status().isNotFound());
		mvc.perform(get(INVENTORY).with(admin)).andExpect(jsonPath("$[?(@.model == 'PF8')].active")
				.value(org.hamcrest.Matchers.contains(false)));
		mvc.perform(post(INVENTORY).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
						.content(PRODUCT.replace(":8", ":-1"))).andExpect(status().isBadRequest());
	}

	private UUID placeOrder() throws Exception {
		String cart = "{\"44130700-0000-4000-8000-000000000003\":2}";
		var cookie = new Cookie("cart", Base64.getUrlEncoder().encodeToString(cart.getBytes()));
		String receipt = mvc.perform(post("/api/cart/checkout").with(user("shopper")).with(csrf()).cookie(cookie)
						.contentType(MediaType.APPLICATION_JSON).content("""
							{"shipping":{"recipientName":"Test","addressLine1":"1 Test","city":"Toronto",
							 "country":"Canada","postalCode":"M3J 1P3"},
							 "card":{"cardholderName":"Test","number":"4242424242424242",
							 "expiryMonth":12,"expiryYear":2099,"cvv":"123"}}
							"""))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		return UUID.fromString(mapper.readTree(receipt).get("orderId").asString());
	}

	private int watermelonStock() {
		return jdbc.sql("SELECT stock FROM items WHERE model = 'Ultra Watermelon'").query(Integer.class).single();
	}

	@Test
	void cancellationRestoresStockOnceAndPreservesOriginalProductAndBuyerDetails() throws Exception {
		int before = watermelonStock();
		UUID id = placeOrder();
		assertThat(watermelonStock()).isEqualTo(before - 2);
		jdbc.sql("UPDATE items SET price = 50, active = false WHERE model = 'Ultra Watermelon'").update();
		String path = SALES + "/" + id;
		change(path, "{\"status\":\"CANCELLED\"}").andExpect(status().isOk())
				.andExpect(jsonPath("$.sale.status").value("CANCELLED"))
				.andExpect(jsonPath("$.items[0].unitPrice").value(3.79))
				.andExpect(jsonPath("$.shipping.city").value("Toronto"))
				.andExpect(jsonPath("$.history[0].changedBy").value("store_owner"));
		change(path, "{\"status\":\"CANCELLED\"}").andExpect(status().isConflict());
		assertThat(watermelonStock()).isEqualTo(before);
	}

	@Test
	void fulfillmentHistoryAndFiltersFollowTheOrder() throws Exception {
		UUID id = placeOrder();
		String path = SALES + "/" + id;
		var admin = user("store_owner").roles("ADMIN");
		change(path, "{\"status\":\"DELIVERED\"}").andExpect(status().isConflict());
		change(path, "{\"status\":\"SHIPPED\"}").andExpect(status().isOk());
		change(path, "{\"status\":\"CANCELLED\"}").andExpect(status().isConflict());
		change(path, "{\"status\":\"DELIVERED\"}").andExpect(status().isOk());
		mvc.perform(get(path).with(admin)).andExpect(jsonPath("$.history", hasSize(2)))
				.andExpect(jsonPath("$.sale.status").value("DELIVERED"));
		mvc.perform(get(SALES).with(admin).param("userId", customer.getId().toString())
						.param("status", "DELIVERED").param("from", "2000-01-01").param("to", "2099-12-31"))
				.andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].id").value(id.toString()));
		mvc.perform(get(SALES).with(admin).param("userId", customer.getId().toString()).param("status", "PLACED"))
				.andExpect(jsonPath("$", hasSize(0)));
		mvc.perform(get(SALES + "?from=2026-12-01&to=2026-01-01").with(admin)).andExpect(status().isBadRequest());
		mvc.perform(get(SALES + "/" + UUID.randomUUID()).with(admin)).andExpect(status().isNotFound());
	}

	@Test
	void savedProfileAndOrdersAreScopedToTheCustomer() throws Exception {
		var shopper = user("shopper");
		var admin = user("store_owner").roles("ADMIN");
		String profile = """
				{"fullName":"Alex Chen","shipping":{"recipientName":"Alex","addressLine1":"2 Test",
				 "city":"York","country":"Canada","postalCode":"M3J 1P3"},
				 "payment":{"token":"TEST_APPROVE","expiryMonth":12,"expiryYear":2099}}
				""";
		String path = USERS + "/" + customer.getId() + "/profile";
		mvc.perform(put("/api/profile").with(shopper).with(csrf())
				.contentType(MediaType.APPLICATION_JSON).content(profile)).andExpect(status().isOk());
		mvc.perform(get(path).with(shopper)).andExpect(status().isForbidden());
		mvc.perform(get(path).with(admin)).andExpect(jsonPath("$.fullName").value("Alex Chen"));
		mvc.perform(put(path).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content(profile.replace("Alex Chen", "Alex Li"))).andExpect(status().isOk());
		mvc.perform(get("/api/profile").with(shopper)).andExpect(jsonPath("$.fullName").value("Alex Li"));
		String product = "44130700-0000-4000-8000-000000000003";
		String cart = "{\"" + product + "\":2}";
		var cookie = new Cookie("cart", Base64.getUrlEncoder().encodeToString(cart.getBytes()));
		var checkout = post("/api/cart/checkout").with(shopper).with(csrf()).cookie(cookie)
				.contentType(MediaType.APPLICATION_JSON).content("""
						{"useSavedShipping":true,"useSavedPayment":true}
						""");
		String body = mvc.perform(checkout).andExpect(status().isCreated())
				.andExpect(jsonPath("$.items[0].quantity").value(2)).andReturn().getResponse().getContentAsString();
		String id = mapper.readTree(body).get("orderId").asString();
		mvc.perform(get("/api/orders").with(shopper)).andExpect(jsonPath("$[0].id").value(id));
		mvc.perform(get("/api/orders/" + id).with(shopper)).andExpect(jsonPath("$.shipping.city").value("York"));
		mvc.perform(get("/api/orders/" + id).with(admin)).andExpect(status().isNotFound());
		mvc.perform(get("/api/orders").with(admin).param("userId", customer.getId().toString()))
				.andExpect(jsonPath("$").isEmpty());
		mvc.perform(get(SALES).with(admin).param("productId", product))
				.andExpect(jsonPath("$[0].id").value(id));
		mvc.perform(get(SALES).with(admin).param("productId", UUID.randomUUID().toString()))
				.andExpect(jsonPath("$").isEmpty());
		mvc.perform(get(INVENTORY + "/" + product + "/history").with(admin))
				.andExpect(jsonPath("$[0].previousStock").isNumber());
	}

	@Test
	void keywordSearchCombinesWithFiltersAndHandlesLiteralWildcards() throws Exception {
		mvc.perform(get("/api/items?search=ULtra&brand=Monster&model=Ultra White"))
				.andExpect(jsonPath("$[0].imageUrl").value("/images/products/monster/monster-ultra-white.jpg"))
				.andExpect(jsonPath("$.length()").value(1));
		mvc.perform(get("/api/items").param("q", "%")).andExpect(jsonPath("$").isEmpty());
		mvc.perform(get("/api/images/zero-sugar.svg")).andExpect(status().isOk());
	}

	@Test
	void registrationSavesProfileAndDeclineKeepsTheOrderUnplaced() throws Exception {
		String request = """
				{"username":"alex_demo","password":"sample password for this test",
				 "profile":{"fullName":"Alex","shipping":{"recipientName":"Alex","addressLine1":"5 Example",
				  "city":"Toronto","country":"Canada","postalCode":"M3J 1P3"},
				  "payment":{"token":"TEST_DECLINE","expiryMonth":12,"expiryYear":2099}}}
				""";
		mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(request))
				.andExpect(status().isCreated()).andExpect(jsonPath("$.profile").doesNotExist());
		var buyer = user("alex_demo");
		mvc.perform(get("/api/profile").with(buyer)).andExpect(jsonPath("$.shipping.city").value("Toronto"));
		String cart = "{\"44130700-0000-4000-8000-000000000003\":1}";
		var cookie = new Cookie("cart", Base64.getUrlEncoder().encodeToString(cart.getBytes()));
		mvc.perform(post("/api/cart/checkout").with(buyer).with(csrf()).cookie(cookie)
				.contentType(MediaType.APPLICATION_JSON).content("""
						{"useSavedShipping":true,"useSavedPayment":true}
						""")).andExpect(status().isPaymentRequired())
				.andExpect(jsonPath("$.message").value("Credit Card Authorization Failed."));
		mvc.perform(get("/api/orders").with(buyer)).andExpect(jsonPath("$").isEmpty());
	}
}
