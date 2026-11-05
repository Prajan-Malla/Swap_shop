package com.swap_shop.swap_shop_backend.repository;

import com.swap_shop.swap_shop_backend.entity.Listing;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ListingRepository
        extends JpaRepository<Listing, Long> {

    List<Listing>
    findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
            String title,
            String description
    );

    List<Listing>
    findByCategoryId(
            Long categoryId
    );

    List<Listing>
    findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCaseAndCategoryId(
            String title,
            String description,
            Long categoryId
    );
}