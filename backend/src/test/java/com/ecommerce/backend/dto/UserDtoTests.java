package com.ecommerce.backend.dto;

import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.model.User;

import static org.assertj.core.api.Assertions.assertThat;

class UserDtoTests {

	private final JsonMapper mapper = new JsonMapper();

	@Test
	void registrationAcceptsCredentialsWithoutExposingThePassword() {
		RegisterRequest request = mapper.readValue("""
				{"username":"alice","password":"example passphrase"}
				""", RegisterRequest.class);

		assertThat(request.username()).isEqualTo("alice");
		assertThat(request.password()).isEqualTo("example passphrase");
		assertThat(request.toString()).doesNotContain(request.password());
		assertThat(mapper.writeValueAsString(request)).doesNotContain("password", request.password());
		try (var factory = Validation.buildDefaultValidatorFactory()) {
			assertThat(factory.getValidator().validate(request)).isEmpty();
		}
	}

	@ParameterizedTest
	@NullAndEmptySource
	@ValueSource(strings = "   ")
	void registrationRequiresBothFields(String blank) {
		try (var factory = Validation.buildDefaultValidatorFactory()) {
			var validator = factory.getValidator();
			assertThat(validator.validate(new RegisterRequest(blank, "example passphrase")))
					.extracting(error -> error.getPropertyPath().toString()).containsExactly("username");
			assertThat(validator.validate(new RegisterRequest("alice", blank)))
					.extracting(error -> error.getPropertyPath().toString()).containsOnly("password");
		}
	}

	@Test
	void responseOnlyIncludesPublicAccountFields() {
		User user = new User("alice", "stored-hash");
		UserResponse response = UserResponse.from(user);

		assertThat(response.id()).isEqualTo(user.getId());
		assertThat(response.username()).isEqualTo(user.getUsername());
		assertThat(response.createdAt()).isEqualTo(user.getCreatedAt());
		assertThat(mapper.valueToTree(response).propertyNames())
				.containsExactlyInAnyOrder("id", "username", "createdAt");
	}
}
