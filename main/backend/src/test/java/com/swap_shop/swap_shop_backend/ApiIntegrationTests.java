package com.swap_shop.swap_shop_backend;

import com.swap_shop.swap_shop_backend.entity.User;
import com.swap_shop.swap_shop_backend.repository.CategoryRepository;
import com.swap_shop.swap_shop_backend.repository.ListingRepository;
import com.swap_shop.swap_shop_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end API tests (Week 5 checklist): valid requests, invalid input,
 * unauthenticated access, ownership violations, missing IDs, image rules,
 * and password hashing. Runs against an in-memory H2 database.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ApiIntegrationTests {

    // Smallest valid file headers for each allowed image type.
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10};

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired ListingRepository listings;
    @Autowired CategoryRepository categories;

    private long textbooksId;
    private long electronicsId;

    @BeforeEach
    void reset() {
        listings.deleteAll();
        users.deleteAll();
        textbooksId = categories.findByName("Textbooks").orElseThrow().getId();
        electronicsId = categories.findByName("Electronics").orElseThrow().getId();
    }

    // ------------------------------------------------------------ helpers

    private MockHttpSession registerAndLogin(String name, String email) throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(name, email, "password123")))
                .andExpect(status().isCreated());

        MvcResult result = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
                .andExpect(status().isOk())
                .andReturn();

        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private static String json(String name, String email, String password) {
        return "{\"name\":\"" + name + "\",\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private static MockMultipartFile image(byte[] bytes) {
        return new MockMultipartFile("image", "photo.png", "image/png", bytes);
    }

    private MockMultipartHttpServletRequestBuilder listingForm(String title, String price, long categoryId) {
        MockMultipartHttpServletRequestBuilder builder = multipart("/api/listings");
        builder.param("title", title)
                .param("description", "Good condition")
                .param("price", price)
                .param("categoryId", String.valueOf(categoryId));
        return builder;
    }

    private long createListing(MockHttpSession session, String title, long categoryId) throws Exception {
        String body = mvc.perform(listingForm(title, "25.00", categoryId).file(image(PNG)).session(session))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Matcher m = Pattern.compile("\"id\":(\\d+)").matcher(body);
        assertThat(m.find()).isTrue();
        return Long.parseLong(m.group(1));
    }

    // --------------------------------------------------------- auth

    @Test
    void registerStoresHashedPasswordAndRejectsDuplicates() throws Exception {
        registerAndLogin("Alice", "alice@uni.edu");

        User alice = users.findByEmail("alice@uni.edu").orElseThrow();
        assertThat(alice.getPassword()).isNotEqualTo("password123").startsWith("$2");

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("Alice", "ALICE@uni.edu", "password123")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("An account with this email already exists"));
    }

    @Test
    void registerValidatesInput() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("Bob", "not-an-email", "password123")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Please provide a valid email"));

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("Bob", "bob@uni.edu", "short")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Password must be 8 to 72 characters"));
    }

    @Test
    void loginWithWrongPasswordFails() throws Exception {
        registerAndLogin("Alice", "alice@uni.edu");

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alice@uni.edu\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void meReturnsUserAndLogoutEndsSession() throws Exception {
        MockHttpSession session = registerAndLogin("Alice", "alice@uni.edu");

        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("alice@uni.edu"))
                .andExpect(jsonPath("$.password").doesNotExist());

        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isOk());

        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void protectedRoutesRequireLogin() throws Exception {
        mvc.perform(get("/api/listings")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("You must be logged in to do that"));
        mvc.perform(get("/api/categories")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/listings/mine")).andExpect(status().isUnauthorized());
        mvc.perform(listingForm("Lamp", "5", textbooksId).file(image(PNG)))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/listings/1")).andExpect(status().isUnauthorized());
    }

    // ------------------------------------------------------ listings

    @Test
    void createListingValidatesFields() throws Exception {
        MockHttpSession s = registerAndLogin("Alice", "alice@uni.edu");

        mvc.perform(listingForm("Lamp", "-5", textbooksId).file(image(PNG)).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Price must be greater than zero"));

        mvc.perform(listingForm("Lamp", "0", textbooksId).file(image(PNG)).session(s))
                .andExpect(status().isBadRequest());

        mvc.perform(listingForm("Lamp", "abc", textbooksId).file(image(PNG)).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Price has an invalid value"));

        mvc.perform(listingForm("Lamp", "5", 99999).file(image(PNG)).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Category not found"));

        mvc.perform(listingForm("   ", "5", textbooksId).file(image(PNG)).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Title is required"));

        mvc.perform(multipart("/api/listings").param("title", "Lamp").param("price", "5")
                        .param("categoryId", String.valueOf(textbooksId)).file(image(PNG)).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Description is required"));

        mvc.perform(listingForm("Lamp", "5", textbooksId).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Image is required"));

        assertThat(listings.count()).isZero();
    }

    @Test
    void imageTypeIsCheckedByContentNotName() throws Exception {
        MockHttpSession s = registerAndLogin("Alice", "alice@uni.edu");

        // An HTML file pretending to be a PNG must be rejected.
        MockMultipartFile fake = new MockMultipartFile(
                "image", "evil.png", "image/png", "<script>alert(1)</script>".getBytes());
        mvc.perform(listingForm("Lamp", "5", textbooksId).file(fake).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only JPEG, PNG, and WebP images are allowed"));

        // A real JPEG named .html is accepted and stored with a .jpg extension.
        MockMultipartFile jpeg = new MockMultipartFile("image", "page.html", "text/html", JPEG);
        mvc.perform(listingForm("Lamp", "5", textbooksId).file(jpeg).session(s))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.imagePath", startsWith("/uploads/")))
                .andExpect(jsonPath("$.imagePath").value(org.hamcrest.Matchers.endsWith(".jpg")));
    }

    @Test
    void imageOver5MbIsRejected() throws Exception {
        MockHttpSession s = registerAndLogin("Alice", "alice@uni.edu");
        byte[] big = new byte[5 * 1024 * 1024 + 10];
        System.arraycopy(PNG, 0, big, 0, PNG.length);

        mvc.perform(listingForm("Lamp", "5", textbooksId).file(image(big)).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Image must be smaller than 5 MB"));
    }

    @Test
    void browseSearchAndFilter() throws Exception {
        MockHttpSession s = registerAndLogin("Alice", "alice@uni.edu");
        createListing(s, "Biology Textbook", textbooksId);
        createListing(s, "Chemistry Textbook", textbooksId);
        createListing(s, "Laptop charger", electronicsId);

        mvc.perform(get("/api/listings").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.listings", hasSize(3)))
                .andExpect(jsonPath("$.listings[0].title").value("Laptop charger")) // newest first
                .andExpect(jsonPath("$.hasMore").value(false));

        mvc.perform(get("/api/listings").param("keyword", "TEXTBOOK").session(s))
                .andExpect(jsonPath("$.listings", hasSize(2)));

        mvc.perform(get("/api/listings").param("categoryId", String.valueOf(electronicsId)).session(s))
                .andExpect(jsonPath("$.listings", hasSize(1)));

        // Keyword AND category must both match (regression: old query used OR).
        mvc.perform(get("/api/listings").param("keyword", "biology")
                        .param("categoryId", String.valueOf(electronicsId)).session(s))
                .andExpect(jsonPath("$.listings", hasSize(0)));

        mvc.perform(get("/api/listings").param("keyword", "condition").session(s)) // matches description
                .andExpect(jsonPath("$.listings", hasSize(3)));

        mvc.perform(get("/api/categories").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(10)))
                .andExpect(jsonPath("$[0].name").value("Textbooks"));
    }

    @Test
    void paginationReturns20PerPage() throws Exception {
        MockHttpSession s = registerAndLogin("Alice", "alice@uni.edu");
        for (int i = 0; i < 21; i++) {
            createListing(s, "Item " + i, textbooksId);
        }

        mvc.perform(get("/api/listings").session(s))
                .andExpect(jsonPath("$.listings", hasSize(20)))
                .andExpect(jsonPath("$.hasMore").value(true))
                .andExpect(jsonPath("$.totalCount").value(21));
        mvc.perform(get("/api/listings").param("page", "1").session(s))
                .andExpect(jsonPath("$.listings", hasSize(1)))
                .andExpect(jsonPath("$.hasMore").value(false));
        mvc.perform(get("/api/listings").param("page", "-1").session(s))
                .andExpect(status().isBadRequest());
    }

    @Test
    void detailsAndMissingIds() throws Exception {
        MockHttpSession s = registerAndLogin("Alice", "alice@uni.edu");
        long id = createListing(s, "Desk lamp", textbooksId);

        mvc.perform(get("/api/listings/" + id).session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Desk lamp"))
                .andExpect(jsonPath("$.ownerName").value("Alice"))
                .andExpect(jsonPath("$.ownedByCurrentUser").value(true))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));

        mvc.perform(get("/api/listings/999999").session(s))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Listing not found"));
        mvc.perform(delete("/api/listings/999999").session(s)).andExpect(status().isNotFound());
        mvc.perform(patch("/api/listings/999999/sold").session(s)).andExpect(status().isNotFound());
        mvc.perform(get("/api/listings/abc").session(s)).andExpect(status().isBadRequest());
    }

    @Test
    void ownerCanEditMarkSoldAndDelete() throws Exception {
        MockHttpSession s = registerAndLogin("Alice", "alice@uni.edu");
        long id = createListing(s, "Desk lamp", textbooksId);

        MockMultipartHttpServletRequestBuilder put = multipart("/api/listings/" + id);
        put.with(req -> { req.setMethod("PUT"); return req; });
        mvc.perform(put.param("title", "Desk lamp (LED)").param("description", "Like new")
                        .param("price", "12.50").param("categoryId", String.valueOf(electronicsId))
                        .session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Desk lamp (LED)"))
                .andExpect(jsonPath("$.price").value(12.5))
                .andExpect(jsonPath("$.categoryName").value("Electronics"))
                .andExpect(jsonPath("$.imagePath", startsWith("/uploads/"))); // image kept

        mvc.perform(patch("/api/listings/" + id + "/sold").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SOLD"));

        // Sold listings disappear from browse but stay in "My listings".
        mvc.perform(get("/api/listings").session(s)).andExpect(jsonPath("$.listings", hasSize(0)));
        mvc.perform(get("/api/listings/mine").session(s))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].status").value("SOLD"));

        mvc.perform(patch("/api/listings/" + id + "/sold").session(s)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"sold\":false}"))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));

        mvc.perform(delete("/api/listings/" + id).session(s)).andExpect(status().isOk());
        assertThat(listings.existsById(id)).isFalse();
    }

    @Test
    void nonOwnerIsRejectedWith403() throws Exception {
        MockHttpSession alice = registerAndLogin("Alice", "alice@uni.edu");
        MockHttpSession bob = registerAndLogin("Bob", "bob@uni.edu");
        long id = createListing(alice, "Desk lamp", textbooksId);

        // Bob can view it...
        mvc.perform(get("/api/listings/" + id).session(bob))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ownedByCurrentUser").value(false));

        // ...but cannot edit, mark sold, or delete it.
        MockMultipartHttpServletRequestBuilder put = multipart("/api/listings/" + id);
        put.with(req -> { req.setMethod("PUT"); return req; });
        mvc.perform(put.param("title", "Hacked").param("description", "x").param("price", "1")
                        .param("categoryId", String.valueOf(textbooksId)).session(bob))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("You can only change your own listings"));

        mvc.perform(patch("/api/listings/" + id + "/sold").session(bob))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/listings/" + id).session(bob))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/listings/mine").session(bob)).andExpect(jsonPath("$", hasSize(0)));

        // Nothing changed.
        mvc.perform(get("/api/listings/" + id).session(alice))
                .andExpect(jsonPath("$.title").value("Desk lamp"))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));
    }
}
