package com.protectyou.claims.document;

import com.protectyou.claims.common.NotFoundException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class LocalFileStorageService {

    private final Path rootDir;

    public LocalFileStorageService(@Value("${claims.storage.upload-dir:./data/uploads}") String uploadDir) {
        this.rootDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public String store(Long claimId, MultipartFile file) {
        try {
            Files.createDirectories(rootDir);
            String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.bin";
            String safeName = Paths.get(original).getFileName().toString().replaceAll("[^a-zA-Z0-9._-]", "_");
            String storageKey = "claim-" + claimId + "/" + UUID.randomUUID() + "-" + safeName;
            Path target = resolveSafe(storageKey);
            Files.createDirectories(target.getParent());
            file.transferTo(target);
            return storageKey;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist uploaded document to local storage", ex);
        }
    }

    public Resource loadAsResource(ClaimDocument document) {
        Path target = resolveSafe(document.getStorageKey());
        if (Files.exists(target)) {
            return new FileSystemResource(target);
        }
        if (document.getStorageKey().startsWith("seed/")) {
            String content = "ProtectYou Insurance — Seeded Evidence Placeholder\n"
                    + "File: " + document.getFileName() + "\n"
                    + "Category: " + document.getCategory() + "\n"
                    + "Uploaded By: " + document.getUploadedBy() + "\n"
                    + "Scan Status: " + document.getScanStatus() + "\n";
            return new ByteArrayResource(content.getBytes(StandardCharsets.UTF_8));
        }
        throw new NotFoundException("Stored file not found for document " + document.getId());
    }

    public void deleteQuietly(String storageKey) {
        if (storageKey == null || storageKey.startsWith("seed/")) {
            return;
        }
        try {
            Files.deleteIfExists(resolveSafe(storageKey));
        } catch (IOException ignored) {
        }
    }

    private Path resolveSafe(String storageKey) {
        Path resolved = rootDir.resolve(storageKey).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new IllegalArgumentException("Invalid storage key path");
        }
        return resolved;
    }
}
