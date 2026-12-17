package com.ecommerce.backend.controller;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import com.ecommerce.backend.TestDatabase;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabase.class)
class ItemControllerTests {

	@Autowired
	private MockMvc mvc;

	@Test
	void guestsGetSummariesInNameOrderByDefault() throws Exception {
		mvc.perform(get("/api/items"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(20)))
				.andExpect(jsonPath("$[0].name").value("Mango Loco"))
				.andExpect(jsonPath("$[19].name").value("Watermelon"))
				.andExpect(jsonPath("$[0].drink.flavour").value("Mango"))
				.andExpect(jsonPath("$[0].drink.sizeMl").value(473))
				.andExpect(jsonPath("$[0].description").doesNotExist());
	}

	@Test
	void sortsNamesDescending() throws Exception {
		mvc.perform(get("/api/items?brand=Monster&sort=name&direction=desc"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].model", contains("Ultra White", "Ultra Watermelon", "Original", "Mango Loco")));
	}

	@Test
	void sortsPricesNumericallyInBothDirectionsWithStableTies() throws Exception {
		mvc.perform(get("/api/items?brand=Monster&sort=price&direction=asc"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].model", contains("Ultra White", "Ultra Watermelon", "Mango Loco", "Original")));
		mvc.perform(get("/api/items?brand=Monster&sort=price&direction=desc"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].model", contains("Mango Loco", "Original", "Ultra Watermelon", "Ultra White")));
	}

	@Test
	void combinesMultipleCategoryChoicesWithBrandAndSort() throws Exception {
		mvc.perform(get("/api/items").param("category", "classic", "ENERGY DRINKS")
						.param("brand", " monster ").param("sort", "price"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].model", contains("Ultra White", "Ultra Watermelon", "Mango Loco", "Original")));
	}

	@Test
	void modelFilterNarrowsTheSelectedBrandAndCategory() throws Exception {
		mvc.perform(get("/api/items?brand=Monster&model=ultra white").param("category", "energy drinks"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].name").value("Ultra White"));
		mvc.perform(get("/api/items?brand=Ghost&model=Ultra White"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void guestsCanViewDetailsById() throws Exception {
		String id = "44130700-0000-4000-8000-000000000001";
		mvc.perform(get("/api/items/{id}", id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(id))
				.andExpect(jsonPath("$.name").value("Mango Loco"))
				.andExpect(jsonPath("$.category").value("Energy drinks"))
				.andExpect(jsonPath("$.brand").value("Monster"))
				.andExpect(jsonPath("$.model").value("Mango Loco"))
				.andExpect(jsonPath("$.price").value(3.99))
				.andExpect(jsonPath("$.description").isNotEmpty());
	}

	@ParameterizedTest
	@ValueSource(strings = {"?sort=rating", "?direction=sideways", "/bad-id"})
	void invalidRequestsReturnJsonErrors(String suffix) throws Exception {
		mvc.perform(get("/api/items" + suffix))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").isNotEmpty());
	}

	@Test
	void unknownItemReturnsNotFound() throws Exception {
		mvc.perform(get("/api/items/00000000-0000-0000-0000-000000000000"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("Item not found"));
	}
}
