package com.ecommerce.backend;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HealthController {

	@GetMapping("/api/health")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void health() {
	}
}
