package com.swap_shop.swap_shop_backend.service;

import com.swap_shop.swap_shop_backend.dto.ListingResponse;
import com.swap_shop.swap_shop_backend.entity.AvailabilityStatus;
import com.swap_shop.swap_shop_backend.entity.Category;
import com.swap_shop.swap_shop_backend.entity.Listing;
import com.swap_shop.swap_shop_backend.entity.User;
import com.swap_shop.swap_shop_backend.repository.CategoryRepository;
import com.swap_shop.swap_shop_backend.repository.ListingRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

/**
 * Business rules for listings. Every write goes through {@link #requireOwner}
 * so only the seller can change their own listing.
 */
@Service
public class ListingService {

    public static final int PAGE_SIZE = 20;
    public static final int MAX_TITLE_LENGTH = 150;
    public static final int MAX_DESCRIPTION_LENGTH = 2000;
    private static final BigDecimal MAX_PRICE = new BigDecimal("99999999.99");

    private final ListingRepository listingRepository;
    private final CategoryRepository categoryRepository;
    private final UserService userService;
    private final ImageStorageService imageStorage;

    public ListingService(
            ListingRepository listingRepository,
            CategoryRepository categoryRepository,
            UserService userService,
            ImageStorageService imageStorage) {
        this.listingRepository = listingRepository;
        this.categoryRepository = categoryRepository;
        this.userService = userService;
        this.imageStorage = imageStorage;
    }

    public record ListingPage(List<ListingResponse> listings, int currentPage, boolean hasMore, long totalCount) {}

    // ---------------------------------------------------------------- reads

    /** Browse/search. Only AVAILABLE listings are shown, newest first. */
    @Transactional(readOnly = true)
    public ListingPage search(String keyword, Long categoryId, int page, String currentEmail) {
        if (page < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page number cannot be negative");
        }

        Specification<Listing> spec = ListingRepository.hasStatus(AvailabilityStatus.AVAILABLE);
        if (keyword != null && !keyword.isBlank()) {
            spec = spec.and(ListingRepository.matchesKeyword(keyword));
        }
        if (categoryId != null) {
            spec = spec.and(ListingRepository.inCategory(categoryId));
        }

        Page<Listing> result = listingRepository.findAll(
                spec,
                PageRequest.of(page, PAGE_SIZE,
                        Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"))));

        Long userId = userService.findUserByEmail(currentEmail).getId();
        List<ListingResponse> listings = result.getContent().stream()
                .map(listing -> ListingResponse.from(listing, userId, false))
                .toList();

        return new ListingPage(listings, page, result.hasNext(), result.getTotalElements());
    }

    @Transactional(readOnly = true)
    public ListingResponse getById(Long id, String currentEmail) {
        Long userId = userService.findUserByEmail(currentEmail).getId();
        return ListingResponse.from(findListing(id), userId, true);
    }

    /** All of the current user's listings (available and sold). */
    @Transactional(readOnly = true)
    public List<ListingResponse> mine(String currentEmail) {
        User user = userService.findUserByEmail(currentEmail);
        return listingRepository.findByOwnerIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(listing -> ListingResponse.from(listing, user.getId(), true))
                .toList();
    }

    // --------------------------------------------------------------- writes

    @Transactional
    public ListingResponse create(String title, String description, BigDecimal price,
                                  Long categoryId, MultipartFile image, String currentEmail) {

        User owner = userService.findUserByEmail(currentEmail);
        Category category = validateFields(title, description, price, categoryId);

        if (image == null || image.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image is required");
        }

        Listing listing = new Listing();
        listing.setTitle(title.trim());
        listing.setDescription(description.trim());
        listing.setPrice(price);
        listing.setCategory(category);
        listing.setOwner(owner);
        listing.setImagePath(imageStorage.store(image));

        return ListingResponse.from(listingRepository.save(listing), owner.getId(), true);
    }

    /** Updates the text fields; replaces the image only if a new one is sent. */
    @Transactional
    public ListingResponse update(Long id, String title, String description, BigDecimal price,
                                  Long categoryId, MultipartFile image, String currentEmail) {

        Listing listing = findListing(id);
        User owner = requireOwner(listing, currentEmail);
        Category category = validateFields(title, description, price, categoryId);

        listing.setTitle(title.trim());
        listing.setDescription(description.trim());
        listing.setPrice(price);
        listing.setCategory(category);

        if (image != null && !image.isEmpty()) {
            String oldImage = listing.getImagePath();
            listing.setImagePath(imageStorage.store(image));
            imageStorage.delete(oldImage);
        }

        return ListingResponse.from(listingRepository.save(listing), owner.getId(), true);
    }

    @Transactional
    public ListingResponse setSold(Long id, boolean sold, String currentEmail) {
        Listing listing = findListing(id);
        User owner = requireOwner(listing, currentEmail);

        listing.setStatus(sold ? AvailabilityStatus.SOLD : AvailabilityStatus.AVAILABLE);
        return ListingResponse.from(listingRepository.save(listing), owner.getId(), true);
    }

    @Transactional
    public void delete(Long id, String currentEmail) {
        Listing listing = findListing(id);
        requireOwner(listing, currentEmail);

        listingRepository.delete(listing);
        imageStorage.delete(listing.getImagePath());
    }

    // -------------------------------------------------------------- helpers

    private Listing findListing(Long id) {
        return listingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
    }

    private User requireOwner(Listing listing, String currentEmail) {
        User user = userService.findUserByEmail(currentEmail);
        if (!listing.getOwner().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You can only change your own listings");
        }
        return user;
    }

    private Category validateFields(String title, String description, BigDecimal price, Long categoryId) {
        if (title == null || title.isBlank()) {
            throw badRequest("Title is required");
        }
        if (title.trim().length() > MAX_TITLE_LENGTH) {
            throw badRequest("Title must be " + MAX_TITLE_LENGTH + " characters or fewer");
        }
        if (description == null || description.isBlank()) {
            throw badRequest("Description is required");
        }
        if (description.trim().length() > MAX_DESCRIPTION_LENGTH) {
            throw badRequest("Description must be " + MAX_DESCRIPTION_LENGTH + " characters or fewer");
        }
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw badRequest("Price must be greater than zero");
        }
        if (price.compareTo(MAX_PRICE) > 0) {
            throw badRequest("Price is too large");
        }
        if (price.scale() > 2) {
            throw badRequest("Price can have at most 2 decimal places");
        }
        if (categoryId == null) {
            throw badRequest("Category is required");
        }
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> badRequest("Category not found"));
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
