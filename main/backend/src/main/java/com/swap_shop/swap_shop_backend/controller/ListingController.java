package com.swap_shop.swap_shop_backend.controller;

import com.swap_shop.swap_shop_backend.dto.ListingResponse;
import com.swap_shop.swap_shop_backend.service.ListingService;
import com.swap_shop.swap_shop_backend.service.ListingService.ListingPage;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Listing endpoints. All require a logged-in user (see SecurityConfig).
 * Ownership checks for edit / delete / sold live in ListingService.
 */
@RestController
@RequestMapping("/api/listings")
public class ListingController {

    private final ListingService listingService;

    public ListingController(ListingService listingService) {
        this.listingService = listingService;
    }

    /** GET /api/listings?keyword=&categoryId=&page= — available listings, newest first. */
    @GetMapping
    public ListingPage getListings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            Authentication authentication) {

        return listingService.search(keyword, categoryId, page, authentication.getName());
    }

    /** GET /api/listings/mine — the current user's listings, including sold ones. */
    @GetMapping("/mine")
    public List<ListingResponse> getMyListings(Authentication authentication) {
        return listingService.mine(authentication.getName());
    }

    @GetMapping("/{id}")
    public ListingResponse getListing(@PathVariable Long id, Authentication authentication) {
        return listingService.getById(id, authentication.getName());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ListingResponse> createListing(
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam BigDecimal price,
            @RequestParam Long categoryId,
            @RequestParam(required = false) MultipartFile image,
            Authentication authentication) {

        ListingResponse created = listingService.create(
                title, description, price, categoryId, image, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /** PUT /api/listings/{id} — multipart; send a new image only to replace it. */
    @PutMapping(path = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ListingResponse updateListing(
            @PathVariable Long id,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam BigDecimal price,
            @RequestParam Long categoryId,
            @RequestParam(required = false) MultipartFile image,
            Authentication authentication) {

        return listingService.update(
                id, title, description, price, categoryId, image, authentication.getName());
    }

    /**
     * PATCH /api/listings/{id}/sold — marks the listing sold.
     * Optional JSON body {"sold": false} marks it available again.
     */
    @PatchMapping("/{id}/sold")
    public ListingResponse markSold(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Boolean> body,
            Authentication authentication) {

        boolean sold = body == null || !Boolean.FALSE.equals(body.get("sold"));
        return listingService.setSold(id, sold, authentication.getName());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteListing(
            @PathVariable Long id, Authentication authentication) {

        listingService.delete(id, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Listing deleted"));
    }
}
