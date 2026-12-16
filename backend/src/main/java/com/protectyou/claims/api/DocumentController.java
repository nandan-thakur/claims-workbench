package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.ClaimDocumentDto;
import com.protectyou.claims.document.DocumentCategory;
import com.protectyou.claims.document.DocumentService;
import com.protectyou.claims.document.DocumentService.DocumentDownload;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/claims/{claimId}/documents")
public class DocumentController {

    private final DocumentService documentService;
    private final ClaimMapper mapper;

    public DocumentController(DocumentService documentService, ClaimMapper mapper) {
        this.documentService = documentService;
        this.mapper = mapper;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ClaimDocumentDto upload(
            @PathVariable Long claimId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("category") DocumentCategory category,
            @RequestParam(value = "uploadedBy", defaultValue = "Adjuster") String uploadedBy
    ) {
        return mapper.toDocumentDto(documentService.upload(claimId, file, category, uploadedBy));
    }

    @GetMapping("/{documentId}/download")
    public ResponseEntity<Resource> download(
            @PathVariable Long claimId,
            @PathVariable Long documentId
    ) {
        DocumentDownload download = documentService.loadForDownload(claimId, documentId);
        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(download.document().getContentType());
        } catch (Exception ex) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(download.document().getFileName()).build().toString()
                )
                .body(download.resource());
    }

    @DeleteMapping("/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long claimId,
            @PathVariable Long documentId,
            @RequestParam(value = "actor", defaultValue = "Adjuster") String actor
    ) {
        documentService.delete(claimId, documentId, actor);
    }
}
