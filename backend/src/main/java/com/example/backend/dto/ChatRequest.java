
package com.example.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ChatRequest(

        @NotEmpty(message = "Conversation history cannot be empty")
        List<@Valid ChatMessage> messages

) {

    public record ChatMessage(

            @NotBlank(message = "Message role is required")
            String role,

            @NotBlank(message = "Message text cannot be empty")
            String text

    ) {
    }
}
