package com.deliverytracker.domain;

import java.time.Instant;
import java.util.Objects;

public record DeliveryOrder(
        String orderId,
        String customerName,
        String restaurantName,
        String courierName,
        String city,
        OrderStatus status,
        int totalCents,
        int etaMinutes,
        Instant createdAt
) {
    public DeliveryOrder {
        Objects.requireNonNull(orderId, "orderId must not be null");
        Objects.requireNonNull(customerName, "customerName must not be null");
        Objects.requireNonNull(restaurantName, "restaurantName must not be null");
        Objects.requireNonNull(courierName, "courierName must not be null");
        Objects.requireNonNull(city, "city must not be null");
        Objects.requireNonNull(status, "status must not be null");
        Objects.requireNonNull(createdAt, "createdAt must not be null");
    }
}
