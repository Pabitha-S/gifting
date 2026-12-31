
package com.example.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRequest(

    @NotBlank(message = "Category name is required")
    @Size(max = 100)
    String name,

    @Size(max = 500)
    String description,

    @Size(max = 1000)
    String imageUrl
) {}
