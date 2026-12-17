package com.ecommerce.backend.config;

import java.io.IOException;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfException;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.dto.ApiError;
import com.ecommerce.backend.service.AccountService;

@Configuration
class SecurityConfig {

	@Bean
	PasswordEncoder passwordEncoder() {
		return new Pbkdf2PasswordEncoder("", 16, 600_000,
				Pbkdf2PasswordEncoder.SecretKeyFactoryAlgorithm.PBKDF2WithHmacSHA256);
	}

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, JsonMapper mapper, AccountService accounts) throws Exception {
		return http
				.authorizeHttpRequests(requests -> requests
						.requestMatchers(HttpMethod.GET, "/api/health", "/api/auth/csrf", "/api/images/*").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/items", "/api/items/{id}").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/cart").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/cart/items").permitAll()
						.requestMatchers(HttpMethod.PUT, "/api/cart/items/{itemId}").permitAll()
						.requestMatchers(HttpMethod.DELETE, "/api/cart/items/{itemId}").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login").permitAll()
						.requestMatchers("/api/admin/**").access((auth, context) ->
								new AuthorizationDecision(accounts.canAccess(auth.get(), true)))
						.anyRequest().access((auth, context) ->
								new AuthorizationDecision(accounts.canAccess(auth.get(), false))))
				.requestCache(AbstractHttpConfigurer::disable)
				.formLogin(login -> login
						.loginPage("/api/auth/login")
						.loginProcessingUrl("/api/auth/login")
						.successHandler((request, response, auth) -> response.setStatus(HttpStatus.OK.value()))
						.failureHandler((request, response, error) ->
								writeError(mapper, response, HttpStatus.UNAUTHORIZED, "Invalid username or password")))
				.logout(logout -> logout
						.logoutUrl("/api/auth/logout")
						.logoutSuccessHandler((request, response, auth) -> response.setStatus(HttpStatus.NO_CONTENT.value())))
				.exceptionHandling(errors -> errors
						.authenticationEntryPoint((request, response, error) ->
								writeError(mapper, response, HttpStatus.UNAUTHORIZED, "Authentication required"))
						.accessDeniedHandler((request, response, error) ->
								writeError(mapper, response, HttpStatus.FORBIDDEN,
										error instanceof CsrfException ? "Missing or invalid CSRF token" : "Access denied")))
				.build();
	}

	// Security filters run before MVC, so controller advice cannot format their errors.
	private void writeError(JsonMapper mapper, HttpServletResponse response, HttpStatus status, String message)
			throws IOException {
		response.setStatus(status.value());
		response.setContentType(MediaType.APPLICATION_JSON_VALUE);
		mapper.writeValue(response.getOutputStream(), new ApiError(message));
	}
}
