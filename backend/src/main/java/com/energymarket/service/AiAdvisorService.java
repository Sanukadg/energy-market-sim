package com.energymarket.service;

import com.energymarket.dto.response.AiInsightResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import okhttp3.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
@Slf4j
public class AiAdvisorService {

    private static final String MODEL = "claude-sonnet-4-20250514";
    private static final String API_URL = "https://api.anthropic.com/v1/messages";

    private static final String BID_STRATEGY_PROMPT = """
            You are an energy market expert advising a power plant operator competing in a
            Sri Lankan electricity spot market. Given the plant's cost structure, historical
            bids, recent clearing prices, and tomorrow's published demand schedule, suggest
            an hourly bidding strategy that balances probability of acceptance against profit
            maximisation. Be specific: for each hour, recommend whether to bid, at what
            capacity, and at what rate. Justify each recommendation in 1-2 sentences.
            Respond in JSON with schema:
            {"summary":"string","slots":[{"period":int,"isBidding":bool,"recommendedCapacityMW":float,"recommendedRatePerKwh":float,"rationale":"string"}]}
            """;

    private static final String MARKET_SUMMARY_PROMPT = """
            You are a market analyst for the National System Operator. Summarise today's
            electricity spot market clearing results in a professional 3-paragraph report.
            Include: overall market health, price trends across the day, standout performers
            or anomalies, and one forward-looking observation for the NSO's market oversight team.
            """;

    private static final String FREE_FORM_PROMPT = """
            You are an expert energy market consultant with deep knowledge of merit-order
            dispatch, competitive electricity markets, and power plant economics. Answer
            questions from power plant operators and market administrators concisely and
            accurately. If a question requires specific market data you haven't been provided,
            say so rather than guessing.
            """;

    @Value("${anthropic.api.key:}")
    private String apiKey;

    private final ObjectMapper objectMapper;
    private final OkHttpClient httpClient;

    public AiAdvisorService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = new OkHttpClient.Builder()
                .connectTimeout(15, TimeUnit.SECONDS)
                .readTimeout(60, TimeUnit.SECONDS)
                .build();
    }

    public AiInsightResponse getBidStrategy(UUID plantId, LocalDate bidDate) {
        String context = "Plant ID: " + plantId + ", Bid date: " + bidDate;
        return callClaude(BID_STRATEGY_PROMPT, context, 2048);
    }

    public AiInsightResponse getDailyMarketSummary(LocalDate date) {
        String context = "Market clearing date: " + date;
        return callClaude(MARKET_SUMMARY_PROMPT, context, 1024);
    }

    public AiInsightResponse freeFormInsight(String userMessage, UUID userId) {
        String context = "User ID: " + userId + "\n\nUser question:\n" + userMessage;
        return callClaude(FREE_FORM_PROMPT, context, 1024);
    }

    private AiInsightResponse callClaude(String systemPrompt, String userContent, int maxTokens) {
        if (apiKey == null || apiKey.isBlank()) {
            return AiInsightResponse.builder()
                    .content("AI advisor is not configured. Set ANTHROPIC_API_KEY to enable Claude integration.")
                    .stub(true)
                    .build();
        }

        long start = System.currentTimeMillis();
        try {
            ObjectNode body = objectMapper.createObjectNode();
            body.put("model", MODEL);
            body.put("max_tokens", maxTokens);
            body.put("system", systemPrompt);
            ArrayNode messages = body.putArray("messages");
            ObjectNode userMsg = messages.addObject();
            userMsg.put("role", "user");
            userMsg.put("content", userContent);

            Request request = new Request.Builder()
                    .url(API_URL)
                    .addHeader("x-api-key", apiKey)
                    .addHeader("anthropic-version", "2023-06-01")
                    .addHeader("Content-Type", "application/json")
                    .post(RequestBody.create(body.toString(), MediaType.parse("application/json")))
                    .build();

            try (Response response = httpClient.newCall(request).execute()) {
                long latency = System.currentTimeMillis() - start;
                String responseBody = response.body() != null ? response.body().string() : "";
                log.info("AI API call latency={}ms status={}", latency, response.code());

                if (!response.isSuccessful()) {
                    return AiInsightResponse.builder()
                            .content("AI service error: " + response.code())
                            .stub(true)
                            .build();
                }

                JsonNode json = objectMapper.readTree(responseBody);
                String content = json.path("content").get(0).path("text").asText();
                return AiInsightResponse.builder().content(content).stub(false).build();
            }
        } catch (IOException e) {
            log.error("AI API call failed", e);
            return AiInsightResponse.builder()
                    .content("AI service unavailable: " + e.getMessage())
                    .stub(true)
                    .build();
        }
    }
}
