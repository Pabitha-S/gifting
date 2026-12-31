
package com.example.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ProductRequest(

    @NotBlank(message = "Product name is required")
    @Size(max = 200)
    String name,

    @Size(max = 2000)
    String description,

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01")
    BigDecimal price,

    @NotBlank
    @Pattern(regexp = "[A-Z]{3}", message = "Use a three-letter currency code")
    String currency,

    @Size(max = 1000)
    String imageUrl,

    @NotNull(message = "Category ID is required")
    Long categoryId
) {}
