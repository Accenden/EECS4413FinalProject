package com.ecommerce.backend.dao;

import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Repository;
import org.springframework.web.util.WebUtils;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import com.ecommerce.backend.exception.InvalidCartException;

@Repository
public class CookieCartDAO implements CartDAO {

	private static final String COOKIE_NAME = "cart";
	private static final Duration LIFETIME = Duration.ofDays(7);
	private static final TypeReference<Map<UUID, Integer>> CONTENTS = new TypeReference<>() {};

	private final HttpServletRequest request;
	private final HttpServletResponse response;
	private final JsonMapper mapper;

	public CookieCartDAO(HttpServletRequest request, HttpServletResponse response, JsonMapper mapper) {
		this.request = request;
		this.response = response;
		this.mapper = mapper;
	}

	@Override
	public Map<UUID, Integer> load() {
		Cookie cookie = WebUtils.getCookie(request, COOKIE_NAME);
		if (cookie == null) {
			return Map.of();
		}

		try {
			byte[] json = Base64.getUrlDecoder().decode(cookie.getValue());
			Map<UUID, Integer> contents = mapper.readValue(json, CONTENTS);
			return contents == null ? Map.of() : contents;
		}
		catch (IllegalArgumentException | JacksonException invalidCookie) {
			// A damaged cookie must not prevent the shopper from starting a fresh cart.
			return Map.of();
		}
	}

	@Override
	public void save(Map<UUID, Integer> quantities) {
		String value = quantities.isEmpty() ? "" : Base64.getUrlEncoder().withoutPadding()
				.encodeToString(mapper.writeValueAsBytes(quantities));
		// Leave room for the cookie attributes so the browser can store the update.
		if (value.length() > 3800) {
			throw new InvalidCartException("Cart has too many different items");
		}
		ResponseCookie cookie = ResponseCookie.from(COOKIE_NAME, value)
				.path("/api/cart")
				.httpOnly(true)
				.secure(request.isSecure())
				.sameSite("Lax")
				.maxAge(quantities.isEmpty() ? Duration.ZERO : LIFETIME)
				.build();
		response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
	}
}
