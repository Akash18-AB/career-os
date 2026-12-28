package com.careeros.application;

import com.careeros.application.dto.ApplicationRequest;
import com.careeros.application.dto.ApplicationResponse;
import com.careeros.application.dto.StatusEventResponse;
import com.careeros.application.dto.StatusUpdateRequest;
import jakarta.validation.Valid;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/applications")
public class JobApplicationController {

    private final JobApplicationService service;

    public JobApplicationController(JobApplicationService service) {
        this.service = service;
    }

    @GetMapping
    public List<ApplicationResponse> list(
            Authentication authentication,
            @RequestParam(required = false) ApplicationStatus status,
            @RequestParam(required = false) String company,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "newest") String sort) {
        return service.list(
                authentication.getName(), status, company, search, sort);
    }

    @PostMapping
    public ResponseEntity<ApplicationResponse> create(
            Authentication authentication,
            @Valid @RequestBody ApplicationRequest request) {
        ApplicationResponse created =
                service.create(authentication.getName(), request);
        return ResponseEntity
                .created(URI.create("/api/v1/applications/" + created.id()))
                .body(created);
    }

    @GetMapping("/{id}")
    public ApplicationResponse get(
            Authentication authentication, @PathVariable UUID id) {
        return service.get(authentication.getName(), id);
    }

    @PutMapping("/{id}")
    public ApplicationResponse update(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody ApplicationRequest request) {
        return service.update(authentication.getName(), id, request);
    }

    @PatchMapping("/{id}/status")
    public ApplicationResponse updateStatus(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody StatusUpdateRequest request) {
        return service.updateStatus(
                authentication.getName(), id, request.status());
    }

    @GetMapping("/{id}/status-history")
    public List<StatusEventResponse> statusHistory(
            Authentication authentication, @PathVariable UUID id) {
        return service.statusHistory(authentication.getName(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            Authentication authentication, @PathVariable UUID id) {
        service.delete(authentication.getName(), id);
    }
}
