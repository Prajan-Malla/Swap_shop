package com.swap_shop.swap_shop_backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.UUID;

/**
 * Saves listing images to local disk.
 *
 * The file type is decided from the file's actual bytes, not from the
 * browser-supplied name or Content-Type, so a renamed HTML/script file
 * can never be stored and served from /uploads.
 */
@Service
public class ImageStorageService {

    public static final long MAX_IMAGE_SIZE = 5L * 1024 * 1024;
    private static final String PUBLIC_PREFIX = "/uploads/";
    private static final Logger log = LoggerFactory.getLogger(ImageStorageService.class);

    private final Path uploadDir;

    public ImageStorageService(@Value("${app.upload-dir:uploads}") String uploadDir) {
        this.uploadDir = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    public Path getUploadDir() {
        return uploadDir;
    }

    /** Stores the image and returns its public path, e.g. "/uploads/uuid.jpg". */
    public String store(MultipartFile image) {
        if (image == null || image.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image is required");
        }
        if (image.getSize() > MAX_IMAGE_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image must be smaller than 5 MB");
        }

        byte[] header = new byte[12];
        int read;
        try (InputStream in = image.getInputStream()) {
            read = in.readNBytes(header, 0, header.length);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read the image");
        }

        String extension = detectExtension(Arrays.copyOf(header, read));
        if (extension == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Only JPEG, PNG, and WebP images are allowed");
        }

        String filename = UUID.randomUUID() + extension;
        try {
            Files.createDirectories(uploadDir);
            try (InputStream in = image.getInputStream()) {
                Files.copy(in, uploadDir.resolve(filename));
            }
        } catch (IOException e) {
            log.error("Could not save image", e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save image");
        }

        return PUBLIC_PREFIX + filename;
    }

    /** Deletes a previously stored image. Failures are logged, never thrown. */
    public void delete(String publicPath) {
        if (publicPath == null || !publicPath.startsWith(PUBLIC_PREFIX)) return;

        Path file = uploadDir.resolve(publicPath.substring(PUBLIC_PREFIX.length())).normalize();
        if (!file.startsWith(uploadDir)) return; // never leave the upload folder

        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            log.warn("Could not delete image {}", file, e);
        }
    }

    static String detectExtension(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return ".png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return ".webp";
        }
        return null;
    }
}
