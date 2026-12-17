package com.ecommerce.backend.service;

import java.util.Locale;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.ecommerce.backend.dao.AccountDAO;
import com.ecommerce.backend.dao.UserDAO;

@Service
public class CustomUserDetailsService implements UserDetailsService {

	private final UserDAO users;
	private final AccountDAO accounts;

	public CustomUserDetailsService(UserDAO users, AccountDAO accounts) {
		this.users = users;
		this.accounts = accounts;
	}

	@Override
	public UserDetails loadUserByUsername(String username) {
		var user = users.findByUsername(username.toLowerCase(Locale.ROOT))
				.orElseThrow(() -> new UsernameNotFoundException("Unknown username"));
		var account = accounts.findByUsername(user.getUsername())
				.orElseThrow(() -> new UsernameNotFoundException("Unknown username"));
		return User.withUsername(user.getUsername())
				.password(user.getPasswordHash())
				.roles(account.role())
				.disabled(!account.enabled())
				.build();
	}
}
