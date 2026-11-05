package com.swap_shop.swap_shop_backend.controller;

import com.swap_shop.swap_shop_backend.entity.Category;
import com.swap_shop.swap_shop_backend.entity.Listing;
import com.swap_shop.swap_shop_backend.entity.User;
import com.swap_shop.swap_shop_backend.repository.CategoryRepository;
import com.swap_shop.swap_shop_backend.repository.ListingRepository;
import com.swap_shop.swap_shop_backend.service.UserService;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

@RestController
@RequestMapping("/api/listings")
public class ListingController {

    private final ListingRepository listingRepository;
    private final CategoryRepository categoryRepository;
    private final UserService userService;

    private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024;

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    public ListingController(
            ListingRepository listingRepository,
            CategoryRepository categoryRepository,
            UserService userService) {

        this.listingRepository = listingRepository;
        this.categoryRepository = categoryRepository;
        this.userService = userService;
    }

    // =========================================================
    // CREATE LISTING
    // =========================================================

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> createListing(
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam BigDecimal price,
            @RequestParam Long categoryId,
            @RequestParam(required = false) MultipartFile image,
            Authentication authentication) {

        // -----------------------------------------
        // Validate title
        // -----------------------------------------

        if (title == null || title.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Title is required"
            );
        }

        // -----------------------------------------
        // Validate description
        // -----------------------------------------

        if (description == null || description.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Description is required"
            );
        }

        // -----------------------------------------
        // Validate price
        // -----------------------------------------

        if (price == null || price.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Price must be zero or greater"
            );
        }

        // -----------------------------------------
        // Validate category
        // -----------------------------------------

        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Category not found"
                ));

        // -----------------------------------------
        // Validate authentication
        // -----------------------------------------

        if (authentication == null ||
                authentication.getName() == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "You must be logged in to create a listing"
            );
        }

        // -----------------------------------------
        // Find logged-in user
        // -----------------------------------------

        User owner = userService.findUserByEmail(authentication.getName());

        if (owner == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        // -----------------------------------------
        // Handle image
        // -----------------------------------------

        String imagePath = null;

        if (image != null && !image.isEmpty()) {

            // Check image size
            if (image.getSize() > MAX_IMAGE_SIZE) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Image must be smaller than 5 MB"
                );
            }

            // Check image type
            String contentType = image.getContentType();

            if (contentType == null ||
                    !ALLOWED_IMAGE_TYPES.contains(contentType)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only JPEG, PNG, and WebP images are allowed"
                );
            }

            // Create uploads directory
            Path uploadDir = Path.of("uploads");

            try {
                Files.createDirectories(uploadDir);

                // Generate unique filename
                String originalFilename = image.getOriginalFilename();

                String extension = "";

                if (originalFilename != null &&
                        originalFilename.contains(".")) {

                    extension = originalFilename.substring(
                            originalFilename.lastIndexOf(".")
                    );
                }

                String filename = UUID.randomUUID() + extension;

                Path filePath = uploadDir.resolve(filename);

                // Save image
                Files.copy(
                        image.getInputStream(),
                        filePath,
                        StandardCopyOption.REPLACE_EXISTING
                );

                imagePath = "/uploads/" + filename;

            } catch (IOException e) {

                throw new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Could not save image"
                );
            }
        }

        // -----------------------------------------
        // Create listing
        // -----------------------------------------

        Listing listing = new Listing();

        listing.setTitle(title.trim());
        listing.setDescription(description.trim());
        listing.setPrice(price);
        listing.setCategory(category);
        listing.setOwner(owner);
        listing.setImagePath(imagePath);

        // -----------------------------------------
        // Save listing
        // -----------------------------------------

        Listing savedListing = listingRepository.save(listing);

        // -----------------------------------------
        // Create response
        // -----------------------------------------

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Listing created successfully");
        response.put("id", savedListing.getId());
        response.put("title", savedListing.getTitle());
        response.put("description", savedListing.getDescription());
        response.put("price", savedListing.getPrice());
        response.put("categoryId", savedListing.getCategory().getId());
        response.put("categoryName", savedListing.getCategory().getName());
        response.put(
                "imagePath",
                savedListing.getImagePath() == null
                        ? ""
                        : savedListing.getImagePath()
        );
        response.put("status", savedListing.getStatus().name());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // =========================================================
    // GET ALL LISTINGS
    // SEARCH + CATEGORY FILTER + PAGINATION
    // =========================================================

    @GetMapping
    public ResponseEntity<Map<String, Object>> getListings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId) {

        // -----------------------------------------
        // Validate page
        // -----------------------------------------

        if (page < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page number cannot be negative"
            );
        }

        List<Listing> filteredListings;

        // =====================================================
        // SEARCH + CATEGORY
        // =====================================================

        if (keyword != null &&
                !keyword.isBlank() &&
                categoryId != null) {

            String searchKeyword = keyword.trim();

            filteredListings =
                    listingRepository
                            .findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCaseAndCategoryId(
                                    searchKeyword,
                                    searchKeyword,
                                    categoryId
                            );
        }

        // =====================================================
        // SEARCH ONLY
        // =====================================================

        else if (keyword != null &&
                !keyword.isBlank()) {

            String searchKeyword = keyword.trim();

            filteredListings =
                    listingRepository
                            .findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
                                    searchKeyword,
                                    searchKeyword
                            );
        }

        // =====================================================
        // CATEGORY ONLY
        // =====================================================

        else if (categoryId != null) {

            filteredListings =
                    listingRepository.findByCategoryId(categoryId);
        }

        // =====================================================
        // NO FILTER
        // =====================================================

        else {

            Page<Listing> listingPage =
                    listingRepository.findAll(
                            PageRequest.of(
                                    page,
                                    20,
                                    Sort.by(
                                            Sort.Direction.DESC,
                                            "createdAt"
                                    )
                            )
                    );

            return buildListingsResponse(
                    listingPage.getContent(),
                    page,
                    listingPage.hasNext()
            );
        }

        // =====================================================
        // PAGINATION FOR FILTERED RESULTS
        // =====================================================

        int start = page * 20;

        int end = Math.min(
                start + 20,
                filteredListings.size()
        );

        List<Listing> pageListings;

        if (start >= filteredListings.size()) {

            pageListings = List.of();

        } else {

            pageListings =
                    filteredListings.subList(start, end);
        }

        boolean hasMore =
                end < filteredListings.size();

        return buildListingsResponse(
                pageListings,
                page,
                hasMore
        );
    }

    // =========================================================
    // GET ONE LISTING BY ID
    // USED FOR LISTING DETAILS PAGE
    // =========================================================

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getListingById(
            @PathVariable Long id) {

        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Listing not found"
                ));

        Map<String, Object> response = new HashMap<>();

        response.put("id", listing.getId());
        response.put("title", listing.getTitle());
        response.put("description", listing.getDescription());
        response.put("price", listing.getPrice());

        response.put(
                "categoryId",
                listing.getCategory().getId()
        );

        response.put(
                "categoryName",
                listing.getCategory().getName()
        );

        response.put(
                "imagePath",
                listing.getImagePath() == null
                        ? ""
                        : listing.getImagePath()
        );

        response.put(
                "status",
                listing.getStatus().name()
        );

        response.put(
                "ownerId",
                listing.getOwner().getId()
        );

        return ResponseEntity.ok(response);
    }

    // =========================================================
    // BUILD LISTINGS RESPONSE
    // =========================================================

    private ResponseEntity<Map<String, Object>> buildListingsResponse(
            List<Listing> listings,
            int page,
            boolean hasMore) {

        List<Map<String, Object>> listingResponse =
                new ArrayList<>();

        for (Listing listing : listings) {

            Map<String, Object> item =
                    new HashMap<>();

            item.put(
                    "id",
                    listing.getId()
            );

            item.put(
                    "title",
                    listing.getTitle()
            );

            item.put(
                    "description",
                    listing.getDescription()
            );

            item.put(
                    "price",
                    listing.getPrice()
            );

            item.put(
                    "categoryId",
                    listing.getCategory().getId()
            );

            item.put(
                    "categoryName",
                    listing.getCategory().getName()
            );

            item.put(
                    "imagePath",
                    listing.getImagePath() == null
                            ? ""
                            : listing.getImagePath()
            );

            item.put(
                    "status",
                    listing.getStatus().name()
            );

            listingResponse.add(item);
        }

        Map<String, Object> response =
                new HashMap<>();

        response.put(
                "listings",
                listingResponse
        );

        response.put(
                "currentPage",
                page
        );

        response.put(
                "hasMore",
                hasMore
        );

        return ResponseEntity.ok(response);
    }

    // =========================================================
    // ERROR HANDLER
    // =========================================================

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>>
    handleResponseStatusException(
            ResponseStatusException ex) {

        Map<String, String> error =
                new HashMap<>();

        error.put(
                "message",
                ex.getReason()
        );

        return ResponseEntity
                .status(ex.getStatusCode())
                .body(error);
    }
}