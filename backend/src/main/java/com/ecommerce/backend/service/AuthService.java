package com.ecommerce.backend.service;

import java.util.Locale;

import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.dao.UserDAO;
import com.ecommerce.backend.dto.RegisterRequest;
import com.ecommerce.backend.dto.UserResponse;
import com.ecommerce.backend.model.User;

@Service
public class AuthService {

	private final UserDAO users;
	private final PasswordEncoder passwordEncoder;
	private final ProfileService profiles;

	public AuthService(UserDAO users, PasswordEncoder passwordEncoder, ProfileService profiles) {
		this.profiles = profiles;
		this.users = users;
		this.passwordEncoder = passwordEncoder;
	}

	@Transactional
	public UserResponse register(RegisterRequest request) {
		String username = request.username().toLowerCase(Locale.ROOT);
		String hash = passwordEncoder.encode(request.password());
		// The DAO checks uniqueness during insertion so simultaneous requests cannot overwrite a user.
		var user = users.save(new User(username, hash));
		if (request.profile() != null) {
			profiles.save(user.getId(), request.profile());
		}
		return UserResponse.from(user);
	}

	public UserResponse getCurrentUser(String username) {
		return users.findByUsername(username)
				.map(UserResponse::from)
				.orElseThrow(() -> new UsernameNotFoundException("Account no longer exists"));
	}
}
