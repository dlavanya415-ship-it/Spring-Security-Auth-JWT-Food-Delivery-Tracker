package com.deliverytracker.domain;

public record OrderQuery(
        String searchText,
        OrderStatus status,
        String city,
        int page,
        int pageSize,
        boolean requireSearchText
) {
    public OrderQuery(String searchText, OrderStatus status, String city, int page, int pageSize) {
        this(searchText, status, city, page, pageSize, false);
    }

    public static OrderQuery ofSearch(String searchText, int page, int pageSize) {
        return new OrderQuery(searchText, null, null, page, pageSize, true);
    }
}
