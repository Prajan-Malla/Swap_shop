package com.swap_shop.swap_shop_backend.repository;

import com.swap_shop.swap_shop_backend.entity.AvailabilityStatus;
import com.swap_shop.swap_shop_backend.entity.Listing;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface ListingRepository
        extends JpaRepository<Listing, Long>, JpaSpecificationExecutor<Listing> {

    List<Listing> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    /** Keyword matches title OR description (case-insensitive). */
    static Specification<Listing> matchesKeyword(String keyword) {
        String pattern = "%" + keyword.trim().toLowerCase() + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("title")), pattern),
                cb.like(cb.lower(root.get("description")), pattern)
        );
    }

    static Specification<Listing> inCategory(Long categoryId) {
        return (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
    }

    static Specification<Listing> hasStatus(AvailabilityStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }
}
