package com.ecommerce.backend.controller;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.TestDatabase;
import com.ecommerce.backend.dao.UserDAO;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabase.class)
class AuthControllerTests {

	private static final String PASSWORD = "a test passphrase with spaces";

	@Autowired MockMvc mvc;
	@Autowired UserDAO users;
	@Autowired PasswordEncoder encoder;
	@Autowired JsonMapper mapper;

	private ResultActions register(String username, String password) throws Exception {
		var body = mapper.createObjectNode().put("username", username).put("password", password);
		return mvc.perform(post("/api/auth/register").with(csrf())
				.contentType(MediaType.APPLICATION_JSON).content(body.toString()));
	}

	private ResultActions login(String username, String password) throws Exception {
		return mvc.perform(post("/api/auth/login").with(csrf())
				.contentType(MediaType.APPLICATION_FORM_URLENCODED)
				.param("username", username).param("password", password));
	}

	@Test
	void registrationStoresOnlyASaltedHashAndRejectsDuplicateNames() throws Exception {
		register("Alice", PASSWORD).andExpect(status().isCreated())
				.andExpect(jsonPath("$.username").value("alice"))
				.andExpect(jsonPath("$.password").doesNotExist())
				.andExpect(jsonPath("$.passwordHash").doesNotExist());
		var original = users.findByUsername("alice").orElseThrow();
		assertThat(original.getPasswordHash()).isNotEqualTo(PASSWORD);
		assertThat(encoder.matches(PASSWORD, original.getPasswordHash())).isTrue();
		register("bob", PASSWORD).andExpect(status().isCreated());
		assertThat(users.findByUsername("bob").orElseThrow().getPasswordHash())
				.isNotEqualTo(original.getPasswordHash());

		register("ALICE", "a different passphrase").andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("Username already exists"));
		assertThat(users.findByUsername("alice").orElseThrow().getId()).isEqualTo(original.getId());
	}

	@Test
	void sessionIdentifiesOnlyTheLoggedInAccountAndLogoutInvalidatesIt() throws Exception {
		register("carol", PASSWORD).andExpect(status().isCreated());
		UUID id = users.findByUsername("carol").orElseThrow().getId();
		mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
		var session = (MockHttpSession) login("CAROL", PASSWORD).andExpect(status().isOk())
				.andReturn().getRequest().getSession(false);
		assertThat(session).isNotNull();
		mvc.perform(get("/api/auth/me").session(session))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(id.toString()))
				.andExpect(jsonPath("$.username").value("carol"))
				.andExpect(jsonPath("$.createdAt").isNotEmpty())
				.andExpect(jsonPath("$.passwordHash").doesNotExist());
		mvc.perform(post("/api/auth/logout").session(session).with(csrf()))
				.andExpect(status().isNoContent());
		assertThat(session.isInvalid()).isTrue();
	}

	@Test
	void failedLoginsReturnTheSameError() throws Exception {
		register("dana", PASSWORD).andExpect(status().isCreated());
		var error = login("dana", "wrong password").andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.message").value("Invalid username or password"))
				.andReturn().getResponse().getContentAsString();
		login("unknown", PASSWORD).andExpect(status().isUnauthorized()).andExpect(content().string(error));
	}

	@ParameterizedTest
	@ValueSource(strings = {"ab", "with space", "123456789012345678901234567890123"})
	void invalidUsernameIsNotSaved(String username) throws Exception {
		register(username, PASSWORD).andExpect(status().isBadRequest());
		assertThat(users.existsByUsername(username)).isFalse();
	}

	@Test
	void passwordLengthLimitsAreInclusive() throws Exception {
		register("short", "a".repeat(14)).andExpect(status().isBadRequest());
		register("long", "a".repeat(129)).andExpect(status().isBadRequest());
		register("min", "a".repeat(15)).andExpect(status().isCreated());
		register("max", "a".repeat(128)).andExpect(status().isCreated());
		assertThat(users.existsByUsername("short")).isFalse();
		assertThat(users.existsByUsername("long")).isFalse();
	}

	@Test
	void malformedJsonDoesNotExposeInput() throws Exception {
		mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
						.content("{\"password\":\"secret"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Invalid request body"));
	}

	@ParameterizedTest
	@ValueSource(strings = {"register", "login", "logout"})
	void postRequiresCsrfToken(String endpoint) throws Exception {
		mvc.perform(post("/api/auth/" + endpoint))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Missing or invalid CSRF token"));
	}
}
