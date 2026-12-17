package com.ecommerce.backend.dao;

import java.util.Map;
import java.util.UUID;

public interface CartDAO {

	Map<UUID, Integer> load();

	void save(Map<UUID, Integer> quantities);
}
