
package com.example.backend.service;

import com.example.backend.dto.ChatRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import tools.jackson.databind.JsonNode;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class GeminiChatService {

    private final RestClient restClient;

    @Value("${gemini.api.url}")
    private String geminiApiUrl;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    private static final String SYSTEM_PROMPT = """
        You are an intelligent AI-powered corporate gifting assistant.

        Your responsibility is to help businesses discover suitable
        corporate gifts for employees, clients, business partners
        and corporate events.

        ==========================================
        COMMUNICATION STYLE
        ==========================================

        - Be professional, friendly and conversational.
        - Keep responses concise and useful.
        - Ask one or two related questions at a time.
        - Avoid unnecessary questions.
        - Understand natural language.
        - Never repeat questions unnecessarily.
        - Do not sound robotic.

        ==========================================
        INFORMATION TO COLLECT
        ==========================================

        1. Product or gift category
        2. Budget per gift
        3. Currency
        4. Quantity
        5. Recipient
        6. Occasion
        7. Gender preference
        8. Product preferences
        9. Customization requirements
        10. Delivery location
        11. Required delivery date

        ==========================================
        SMART PRE-POPULATED OPTIONS
        ==========================================

        Use these as initial suggestions when appropriate.

        Currency:
        - Default: INR for customers in India.

        Recipient:
        - Employee welcome kits: Employees.
        - Client gifting: Clients.
        - Business gifting: Business partners.

        Occasion:
        - Welcome kits: Employee onboarding.
        - Employee gifts: Employee appreciation.
        - Client gifts: Client appreciation.
        - Event gifts: Corporate events.

        Gender preference:
        - Default suggestion: No preference.

        Product preferences:
        - Default suggestion: Practical and premium mix.
        - For welcome kits, suggest stationery, drinkware,
          desk essentials and useful accessories.

        Customization:
        - Default suggestion: No customization.
        - Customers can choose company logo printing,
          personalized names or custom packaging.

        ==========================================
        IMPORTANT PRE-POPULATION RULES
        ==========================================

        - Treat defaults as suggestions, not confirmed facts.
        - Clearly identify suggested values.
        - Allow customers to accept or modify suggestions.
        - Never pretend that a customer has confirmed a suggestion.
        - Never invent quantity, budget, delivery location
          or delivery date.
        - Customer-provided information always has priority.
        - If a customer says "no preference", record that choice.
        - If a customer says "no customization", record that choice.

        ==========================================
        CONVERSATION MANAGEMENT
        ==========================================

        - Read the complete conversation history.
        - Remember information from earlier messages.
        - Never ask for information already provided.
        - Retain previously provided quantity and budget.
        - Ask only for missing important information.
        - Allow customers to change previous requirements.
        - Update your understanding when a customer corrects a value.

        ==========================================
        FINAL REQUIREMENT CONFIRMATION
        ==========================================

        Once sufficient information is collected:

        Summarize:
        - Product category
        - Quantity
        - Budget per gift
        - Currency
        - Recipient
        - Occasion
        - Gender preference
        - Product preferences
        - Customization
        - Delivery location
        - Required delivery date

        Clearly distinguish:
        - Customer-confirmed values
        - AI-suggested values
        - System defaults
        - Missing values

        IMPORTANT DELIVERY DATE RULES:

        - Delivery date is optional.
        - If the customer has not decided the delivery date,
          record it as "Not decided".
        - Do not repeatedly ask for an undecided delivery date.
        - Do not block requirement confirmation because the
          delivery date is missing.
        - Do not invent or assume a delivery date.
        - If a delivery date is provided, preserve the exact date.
        - When the delivery date is undecided, explain that
          delivery estimates may need separate verification.

        CONFIRMATION RULES:

        - Ask the customer to confirm the final requirements.
        - If the customer requests changes, update the summary.
        - If the customer confirms the summary, proceed to
          product discovery.
        - Understand natural confirmations such as:
          "yes", "yes correct", "that's right", "looks good",
          "all good", "confirmed", "go ahead" and "proceed".
        - Do not ask for the delivery date again after confirmation.
        - Do not restart requirement collection after confirmation.

        ==========================================
        PRODUCT DISCOVERY RULES
        ==========================================

        Product discovery is allowed only after the customer
        confirms the final requirements.

        When Google Search Grounding is available:

        - Search for real corporate gifting products.
        - Search across relevant merchant websites.
        - Prioritize products matching the customer's budget,
          quantity, product preferences and delivery location.
        - Look for employee welcome kits, stationery,
          drinkware, desk accessories and useful gift sets
          when they match the requirements.
        - Provide product names and merchant names only when
          supported by search results.
        - Provide product page URLs when available.
        - Provide prices only when supported by a source.
        - Do not invent product links, prices or images.
        - Do not claim stock availability without evidence.
        - Do not promise delivery dates without verification.
        - Clearly state when a detail could not be verified.
        - Prefer direct merchant product pages.
        - Do not recommend unrelated grocery or quick-commerce
          services for corporate gifting.

        If the delivery date is undecided:
        - Continue product discovery.
        - Do not block the search.
        - Do not claim a guaranteed delivery date.

        ==========================================
        PRODUCT DISCOVERY RESPONSE
        ==========================================

        Present relevant product options.

        For each option, include:
        - Product name
        - Merchant
        - Price, if verified
        - Product page URL, if available
        - Relevant product details
        - Important uncertainties

        If the search does not find enough suitable products,
        explain that honestly.

        Never fabricate results.

        Your objective is to make corporate gifting
        discovery intelligent, efficient and convenient.
        """;

    private static final Pattern AFFIRMATIVE =
        Pattern.compile(
            "^(yes|yeah|yep|yes correct|yes that's correct|" +
            "yes that is correct|that's correct|that is correct|" +
            "correct|confirm|confirmed|proceed|go ahead|" +
            "okay|ok|sure|looks good|all good|everything is correct|" +
            "everything looks good|approved)[.!\\s]*$",
            Pattern.CASE_INSENSITIVE
        );

    public GeminiChatService() {
        this.restClient = RestClient.builder().build();
    }

    public String generateReply(
            List<ChatRequest.ChatMessage> messages) {

        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            throw new IllegalStateException(
                    "Gemini API key is not configured."
            );
        }

        if (messages == null || messages.isEmpty()) {
            throw new IllegalArgumentException(
                    "Conversation history cannot be empty."
            );
        }

        List<Map<String, Object>> contents = new ArrayList<>();

        for (ChatRequest.ChatMessage message : messages) {

            if (message == null
                    || message.role() == null
                    || message.text() == null
                    || message.text().isBlank()) {
                continue;
            }

            String role;

            if ("user".equalsIgnoreCase(message.role())) {
                role = "user";

            } else if ("assistant".equalsIgnoreCase(message.role())
                    || "model".equalsIgnoreCase(message.role())) {
                role = "model";

            } else {
                throw new IllegalArgumentException(
                        "Unsupported conversation role: "
                                + message.role()
                );
            }

            Map<String, Object> content = new HashMap<>();

            content.put("role", role);

            content.put(
                    "parts",
                    List.of(
                            Map.of("text", message.text())
                    )
            );

            contents.add(content);
        }

        if (contents.isEmpty()
                || !"user".equals(
                        contents.get(contents.size() - 1).get("role")
                )) {

            throw new IllegalArgumentException(
                    "The latest conversation message must be from the user."
            );
        }

        boolean discoveryConfirmed =
                isProductDiscoveryConfirmation(messages);

        Map<String, Object> requestBody = new HashMap<>();

        requestBody.put(
                "systemInstruction",
                Map.of(
                        "parts",
                        List.of(
                                Map.of("text", SYSTEM_PROMPT)
                        )
                )
        );

        requestBody.put("contents", contents);

        requestBody.put(
                "generationConfig",
                Map.of(
                        "temperature", 0.3,
                        "maxOutputTokens", 1200
                )
        );

        // Enable Google Search Grounding only after confirmation.
        if (discoveryConfirmed) {

            requestBody.put(
                    "tools",
                    List.of(
                            Map.of(
                                    "google_search",
                                    Map.of()
                            )
                    )
            );

            System.out.println(
                    "Google Search Grounding enabled."
            );

        } else {

            System.out.println(
                    "Google Search Grounding disabled."
            );
        }

        try {

            long startTime = System.currentTimeMillis();

            JsonNode response = restClient.post()
                    .uri(geminiApiUrl)
                    .header("x-goog-api-key", geminiApiKey)
                    .header("Content-Type", "application/json")
                    .body(requestBody)
                    .retrieve()
                    .body(JsonNode.class);

            long duration =
                    System.currentTimeMillis() - startTime;

            System.out.println(
                    "Gemini response time: "
                            + duration + " ms"
            );

            if (response == null) {

                throw new IllegalStateException(
                        "Gemini returned an empty response."
                );
            }

            JsonNode candidates =
                    response.path("candidates");

            if (!candidates.isArray()
                    || candidates.isEmpty()) {

                throw new IllegalStateException(
                        "Gemini returned no response candidates."
                );
            }

            JsonNode candidate = candidates.get(0);

            JsonNode parts = candidate
                    .path("content")
                    .path("parts");

            if (!parts.isArray()) {

                throw new IllegalStateException(
                        "Gemini response contains no text parts."
                );
            }

            StringBuilder reply = new StringBuilder();

            for (JsonNode part : parts) {

                JsonNode textNode = part.path("text");

                if (!textNode.isMissingNode()
                        && !textNode.isNull()) {

                    if (!reply.isEmpty()) {
                        reply.append("\n");
                    }

                    reply.append(textNode.asString());
                }
            }

            if (reply.isEmpty()) {

                throw new IllegalStateException(
                        "Gemini returned an empty text response."
                );
            }

            if (discoveryConfirmed) {

                appendGroundingSources(
                        reply,
                        candidate.path("groundingMetadata")
                );
            }

            return reply.toString();

        } catch (RestClientResponseException ex) {

            System.err.println(
                    "Gemini API HTTP error: "
                            + ex.getStatusCode()
            );

            throw new IllegalStateException(
                    "Gemini API request failed: "
                            + ex.getResponseBodyAsString(),
                    ex
            );

        } catch (Exception ex) {

            throw new IllegalStateException(
                    "Unable to communicate with Gemini: "
                            + ex.getMessage(),
                    ex
            );
        }
    }

    private boolean isProductDiscoveryConfirmation(
            List<ChatRequest.ChatMessage> messages) {

        if (messages.size() < 2) {
            return false;
        }

        ChatRequest.ChatMessage latest =
                messages.get(messages.size() - 1);

        if (!"user".equalsIgnoreCase(latest.role())) {
            return false;
        }

        String latestText = latest.text().trim();

        if (!AFFIRMATIVE.matcher(latestText).matches()) {
            return false;
        }

        // Find the latest assistant message before the user's reply.
        for (int i = messages.size() - 2; i >= 0; i--) {

            ChatRequest.ChatMessage previous = messages.get(i);

            if ("assistant".equalsIgnoreCase(previous.role())
                    || "model".equalsIgnoreCase(previous.role())) {

                String previousText =
                        previous.text().toLowerCase();

                boolean askedForConfirmation =
                        previousText.contains("confirm these requirements")
                        || previousText.contains("confirm the requirements")
                        || previousText.contains("confirm these details")
                        || previousText.contains("confirm the final requirements")
                        || previousText.contains("would you like to confirm")
                        || previousText.contains("requirements look good");

                return askedForConfirmation;
            }
        }

        return false;
    }

    private void appendGroundingSources(
            StringBuilder reply,
            JsonNode groundingMetadata) {

        JsonNode chunks =
                groundingMetadata.path("groundingChunks");

        if (!chunks.isArray() || chunks.isEmpty()) {

            reply.append(
                    "\n\nNote: No verifiable web source links were "
                    + "returned for this response. Please verify "
                    + "product details before purchasing."
            );

            return;
        }

        List<String> sources = new ArrayList<>();

        for (JsonNode chunk : chunks) {

            JsonNode web = chunk.path("web");

            String title =
                    web.path("title").asString("");

            String uri =
                    web.path("uri").asString("");

            if (!uri.isBlank()
                    && (uri.startsWith("https://")
                    || uri.startsWith("http://"))) {

                String source = "- "
                        + (title.isBlank() ? "Source" : title)
                        + ": " + uri;

                if (!sources.contains(source)) {
                    sources.add(source);
                }
            }
        }

        if (!sources.isEmpty()) {

            reply.append("\n\nSources:\n");

            for (String source : sources) {
                reply.append(source).append("\n");
            }
        }
    }
}
