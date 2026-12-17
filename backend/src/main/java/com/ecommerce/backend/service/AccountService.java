package com.ecommerce.backend.service;

import java.util.List;
import java.util.UUID;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.ecommerce.backend.dao.AccountDAO;
import com.ecommerce.backend.exception.RecordNotFoundException;
import com.ecommerce.backend.exception.StoreConflictException;
import com.ecommerce.backend.model.Account;

@Service
public class AccountService {

	private final AccountDAO accounts;

	public AccountService(AccountDAO accounts) {
		this.accounts = accounts;
	}

	public boolean canAccess(Authentication auth, boolean adminOnly) {
		if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
			return false;
		}
		if (adminOnly && !auth.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_ADMIN"))) {
			return false;
		}
		// Recheck the database so disabling an account also blocks existing sessions.
		return accounts.findByUsername(auth.getName())
				.filter(Account::enabled)
				.filter(account -> !adminOnly || account.hasAdminRole())
				.isPresent();
	}

	public Account current(String username) {
		return accounts.findByUsername(username)
				.orElseThrow(() -> new UsernameNotFoundException("Account no longer exists"));
	}

	public List<Account> list() {
		return accounts.findAll();
	}

	public Account setEnabled(String actor, UUID id, boolean enabled) {
		Account self = current(actor);
		if (!enabled && self.id().equals(id)) {
			throw new StoreConflictException("You cannot disable your own account");
		}
		return accounts.setEnabled(id, enabled)
				.orElseThrow(() -> new RecordNotFoundException("Account not found"));
	}
}
