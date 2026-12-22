package com.deliverytracker;

import com.deliverytracker.config.TrackerConfig;
import com.deliverytracker.config.TrackerConfigLoader;
import com.deliverytracker.config.TrackerProperties;
import com.deliverytracker.domain.DeliveryOrder;
import com.deliverytracker.repository.DeliveryOrderRepository;
import com.deliverytracker.repository.InMemoryDeliveryOrderRepository;
import com.deliverytracker.seed.DeliveryOrderSeeder;
import java.util.List;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
@EnableConfigurationProperties(TrackerProperties.class)
public class FoodDeliveryTrackerApplication {

    public static void main(String[] args) {
        SpringApplication.run(FoodDeliveryTrackerApplication.class, args);
    }

    @Bean
    public TrackerConfig trackerConfig(TrackerProperties properties) {
        return TrackerConfigLoader.load(properties);
    }

    @Bean
    public DeliveryOrderSeeder deliveryOrderSeeder() {
        return new DeliveryOrderSeeder();
    }

    @Bean
    public DeliveryOrderRepository deliveryOrderRepository(
            TrackerConfig trackerConfig,
            DeliveryOrderSeeder seeder
    ) {
        DeliveryOrderSeeder.SeedResult seedResult =
                seeder.seed(trackerConfig.datasetSize(), trackerConfig.randomSeed());
        List<DeliveryOrder> orders = seedResult.orders();
        return new InMemoryDeliveryOrderRepository(orders, seedResult.elapsedNanos());
    }
}
