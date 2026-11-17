package com.swap_shop.swap_shop_backend.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * When the React app is bundled into the backend (see Dockerfile), page URLs
 * such as /listings/5 must return index.html so React Router can handle them
 * after a refresh or when opened from a link.
 */
@Controller
public class SpaController {

    @GetMapping({"/login", "/register", "/my-listings", "/listings/**"})
    public String index() {
        return "forward:/index.html";
    }
}
