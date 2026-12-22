package com.deliverytracker.web;

import com.deliverytracker.config.TrackerConfig;
import com.deliverytracker.domain.OrderPage;
import com.deliverytracker.domain.OrderQuery;
import com.deliverytracker.domain.OrderStatus;
import com.deliverytracker.exception.InvalidOrderQueryException;
import com.deliverytracker.service.DeliveryOrderService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DeliveryOrderController {

    private final DeliveryOrderService service;

    public DeliveryOrderController(DeliveryOrderService service) {
        this.service = service;
    }

    @GetMapping("/orders")
    public OrderPage listOrders(
            @RequestParam(name = "q", required = false, defaultValue = "") String query,
            @RequestParam(name = "status", required = false) OrderStatus status,
            @RequestParam(name = "city", required = false, defaultValue = "") String city,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "pageSize", defaultValue = "25") int pageSize
    ) {
        return service.searchOrders(new OrderQuery(query, status, city, page, pageSize, false));
    }

    @GetMapping("/config")
    public TrackerConfig config() {
        return service.getConfig();
    }

    @ExceptionHandler(InvalidOrderQueryException.class)
    public ResponseEntity<Map<String, String>> handleInvalidQuery(InvalidOrderQueryException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "errorCode", ex.getErrorCode().name(),
                "message", ex.getMessage()
        ));
    }
}
