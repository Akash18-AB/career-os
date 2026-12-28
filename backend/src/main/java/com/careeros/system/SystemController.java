package com.careeros.system;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/system")
public class SystemController {

    @GetMapping
    public SystemInfo info() {
        return new SystemInfo("CareerOS", "foundation");
    }

    public record SystemInfo(String service, String phase) {}
}
