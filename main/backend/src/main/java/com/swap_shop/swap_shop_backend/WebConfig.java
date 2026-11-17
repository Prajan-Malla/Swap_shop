package com.swap_shop.swap_shop_backend;

import com.swap_shop.swap_shop_backend.service.ImageStorageService;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Serves uploaded listing images from the upload folder at /uploads/**. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final ImageStorageService imageStorage;

    public WebConfig(ImageStorageService imageStorage) {
        this.imageStorage = imageStorage;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = imageStorage.getUploadDir().toUri().toString();
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location.endsWith("/") ? location : location + "/");
    }
}
