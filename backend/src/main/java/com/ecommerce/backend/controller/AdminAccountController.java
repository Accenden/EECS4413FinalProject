package com.ecommerce.backend.controller;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.model.Account;
import com.ecommerce.backend.service.AccountService;

@RestController
@RequestMapping("/api/admin/users")
public class AdminAccountController {

	public record AccessRequest(@NotNull(message = "Enabled is required") Boolean enabled) {}

	private final AccountService accounts;

	public AdminAccountController(AccountService accounts) {
		this.accounts = accounts;
	}

	@GetMapping
	public List<Account> list() {
		return accounts.list();
	}

	@PatchMapping("/{id}")
	public Account setEnabled(Principal principal, @PathVariable UUID id, @Valid @RequestBody AccessRequest request) {
		return accounts.setEnabled(principal.getName(), id, request.enabled());
	}
}
