package com.deliverytracker.service;

import com.deliverytracker.config.TrackerConfig;
import com.deliverytracker.domain.OrderQuery;
import com.deliverytracker.domain.OrderStatus;
import com.deliverytracker.exception.InvalidOrderQueryException;
import com.deliverytracker.exception.InvalidOrderQueryException.ErrorCode;

public class OrderQueryValidator {

    private final TrackerConfig config;

    public OrderQueryValidator(TrackerConfig config) {
        this.config = config;
    }

    public ValidatedQuery validate(OrderQuery query) {
        if (query == null) {
            throw new InvalidOrderQueryException(ErrorCode.NULL_QUERY, "Order query must not be null");
        }

        String rawSearch = query.searchText();
        String sanitizedSearch = stripControlCharacters(rawSearch).trim();

        if (rawSearch != null && rawSearch.length() > config.maxQueryLength()) {
            throw new InvalidOrderQueryException(
                    ErrorCode.OVERSIZED_QUERY,
                    "Search query exceeds maximum length of " + config.maxQueryLength() + " characters"
            );
        }

        if (query.requireSearchText()) {
            if (rawSearch == null) {
                throw new InvalidOrderQueryException(ErrorCode.NULL_QUERY, "Search text must not be null");
            }
            if (sanitizedSearch.isEmpty()) {
                throw new InvalidOrderQueryException(
                        ErrorCode.BLANK_QUERY,
                        "Search text must not be blank or contain only control characters"
                );
            }
        }

        String sanitizedCity = stripControlCharacters(query.city()).trim();
        if (query.city() != null && query.city().length() > config.maxQueryLength()) {
            throw new InvalidOrderQueryException(
                    ErrorCode.INVALID_CITY,
                    "City filter exceeds maximum length of " + config.maxQueryLength() + " characters"
            );
        }

        int clampedPage = Math.max(0, query.page());
        int requestedSize = query.pageSize();
        int clampedPageSize;
        if (requestedSize <= 0) {
            clampedPageSize = config.defaultPageSize();
        } else {
            clampedPageSize = Math.min(requestedSize, config.maxPageSize());
        }

        return new ValidatedQuery(
                sanitizedSearch,
                query.status(),
                sanitizedCity,
                clampedPage,
                clampedPageSize
        );
    }

    public static String stripControlCharacters(String input) {
        if (input == null || input.isEmpty()) {
            return "";
        }
        StringBuilder builder = new StringBuilder(input.length());
        for (int i = 0; i < input.length(); i++) {
            char ch = input.charAt(i);
            if (!Character.isISOControl(ch)) {
                builder.append(ch);
            }
        }
        return builder.toString();
    }

    public static String sanitizeForLog(String input) {
        String stripped = stripControlCharacters(input)
                .replace('\r', '_')
                .replace('\n', '_')
                .replace('\t', ' ')
                .trim();
        return stripped.length() > 80 ? stripped.substring(0, 80) : stripped;
    }

    public record ValidatedQuery(
            String sanitizedSearch,
            OrderStatus status,
            String sanitizedCity,
            int page,
            int pageSize
    ) {
        public boolean hasSearch() {
            return !sanitizedSearch.isEmpty();
        }

        public boolean hasCity() {
            return !sanitizedCity.isEmpty();
        }
    }
}
