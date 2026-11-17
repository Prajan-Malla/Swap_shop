package com.swap_shop.swap_shop_backend.dto;

import com.swap_shop.swap_shop_backend.entity.Listing;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * JSON shape for a listing. The seller's email is only included on the
 * details endpoint so buyers can contact them (there is no messaging in v1).
 */
public record ListingResponse(
        Long id,
        String title,
        String description,
        BigDecimal price,
        Long categoryId,
        String categoryName,
        String imagePath,
        String status,
        Long ownerId,
        String ownerName,
        String ownerEmail,
        boolean ownedByCurrentUser,
        LocalDateTime createdAt) {

    public static ListingResponse from(Listing listing, Long currentUserId, boolean includeEmail) {
        return new ListingResponse(
                listing.getId(),
                listing.getTitle(),
                listing.getDescription(),
                listing.getPrice(),
                listing.getCategory().getId(),
                listing.getCategory().getName(),
                listing.getImagePath() == null ? "" : listing.getImagePath(),
                listing.getStatus().name(),
                listing.getOwner().getId(),
                listing.getOwner().getName(),
                includeEmail ? listing.getOwner().getEmail() : null,
                listing.getOwner().getId().equals(currentUserId),
                listing.getCreatedAt()
        );
    }
}
