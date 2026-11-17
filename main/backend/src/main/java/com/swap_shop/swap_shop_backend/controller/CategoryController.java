package com.swap_shop.swap_shop_backend.controller;

import com.swap_shop.swap_shop_backend.entity.Category;
import com.swap_shop.swap_shop_backend.repository.CategoryRepository;

import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryRepository categoryRepository;

    public CategoryController(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    /** GET /api/categories — [{id, name}], in seed order. */
    @GetMapping
    public List<Category> getCategories() {
        return categoryRepository.findAll(Sort.by("id"));
    }
}
