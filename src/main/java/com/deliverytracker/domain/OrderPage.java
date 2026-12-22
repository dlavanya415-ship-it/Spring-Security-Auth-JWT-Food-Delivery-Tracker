package com.deliverytracker.domain;

import java.util.List;

public record OrderPage(
        List<DeliveryOrder> items,
        int page,
        int pageSize,
        int totalMatches,
        int totalPages,
        String sanitizedQuery,
        long elapsedNanos,
        double elapsedMs,
        String operation
) {
    public OrderPage {
        items = items == null ? List.of() : List.copyOf(items);
    }

    public static OrderPage empty(
            int page,
            int pageSize,
            String sanitizedQuery,
            long elapsedNanos,
            String operation
    ) {
        return new OrderPage(
                List.of(),
                page,
                pageSize,
                0,
                0,
                sanitizedQuery,
                elapsedNanos,
                elapsedNanos / 1_000_000.0,
                operation
        );
    }
}
