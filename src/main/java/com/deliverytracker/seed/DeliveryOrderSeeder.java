package com.deliverytracker.seed;

import com.deliverytracker.domain.DeliveryOrder;
import com.deliverytracker.domain.OrderStatus;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class DeliveryOrderSeeder {

    private static final String[] FIRST_NAMES = {
            "Aarav", "Maya", "Liam", "Priya", "Noah", "Sora", "Elena", "Mateo", "Hana", "Ethan",
            "Nadia", "Lucas", "Zara", "Owen", "Chloe", "Rohan"
    };

    private static final String[] LAST_NAMES = {
            "Patel", "Chen", "Kim", "Garcia", "Rivera", "Singh", "Kowalski", "Bennett", "Tanaka",
            "Okafor", "Moreau", "Silva", "Hassan", "Brooks", "Nair", "Walsh"
    };

    private static final String[] RESTAURANTS = {
            "Saffron Kitchen", "Noodle District", "Bistro Verde", "Hearth & Rye", "Taco Sol",
            "Bamboo Bowl", "Pizzeria Corso", "Harbor Sushi", "Cedar Grill", "Curry House",
            "Corner Dumpling", "Oakwood Burgers"
    };

    private static final String[] COURIERS = {
            "Alex M.", "Jordan T.", "Samira K.", "Diego R.", "Tessa L.", "Devon B.",
            "Kenji W.", "Fatima A.", "Marco P.", "Nora H."
    };

    private static final String[] CITIES = {
            "Seattle", "Austin", "Chicago", "Denver", "Boston", "Portland", "Atlanta", "Miami"
    };

    private static final OrderStatus[] STATUSES = OrderStatus.values();
    private static final Instant BASE_TIME = Instant.parse("2026-04-01T12:00:00Z");

    public SeedResult seed(int datasetSize, long randomSeed) {
        if (datasetSize <= 0) {
            throw new IllegalArgumentException("datasetSize must be positive");
        }
        long startNanos = System.nanoTime();
        Random random = new Random(randomSeed);
        List<DeliveryOrder> orders = new ArrayList<>(datasetSize);

        for (int i = 0; i < datasetSize; i++) {
            String orderId = "ORD-" + String.format("%06d", i + 1);
            String customerName = FIRST_NAMES[random.nextInt(FIRST_NAMES.length)]
                    + " " + LAST_NAMES[random.nextInt(LAST_NAMES.length)];
            String restaurantName = RESTAURANTS[random.nextInt(RESTAURANTS.length)];
            String courierName = COURIERS[random.nextInt(COURIERS.length)];
            String city = CITIES[random.nextInt(CITIES.length)];
            OrderStatus status = STATUSES[random.nextInt(STATUSES.length)];
            int totalCents = 1150 + random.nextInt(7850);
            int etaMinutes = 8 + random.nextInt(52);
            Instant createdAt = BASE_TIME.minusSeconds((long) i * 17L);

            orders.add(new DeliveryOrder(
                    orderId,
                    customerName,
                    restaurantName,
                    courierName,
                    city,
                    status,
                    totalCents,
                    etaMinutes,
                    createdAt
            ));
        }

        long elapsedNanos = System.nanoTime() - startNanos;
        return new SeedResult(List.copyOf(orders), elapsedNanos);
    }

    public record SeedResult(List<DeliveryOrder> orders, long elapsedNanos) {
        public double elapsedMs() {
            return elapsedNanos / 1_000_000.0;
        }
    }
}
