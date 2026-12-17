package com.ecommerce.backend.config;

import java.util.Locale;

import org.springframework.context.annotation.Configuration;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.ecommerce.backend.model.ItemQuery;

@Configuration
class ItemQueryConfig implements WebMvcConfigurer {

	@Override
	public void addFormatters(FormatterRegistry registry) {
		registry.addConverter(String.class, ItemQuery.Sort.class,
				value -> ItemQuery.Sort.valueOf(value.strip().toUpperCase(Locale.ROOT)));
		registry.addConverter(String.class, ItemQuery.Direction.class,
				value -> ItemQuery.Direction.valueOf(value.strip().toUpperCase(Locale.ROOT)));
	}
}
