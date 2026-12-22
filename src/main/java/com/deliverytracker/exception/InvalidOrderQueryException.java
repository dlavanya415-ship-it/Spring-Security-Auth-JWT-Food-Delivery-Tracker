package com.deliverytracker.exception;

public class InvalidOrderQueryException extends RuntimeException {

    private final ErrorCode errorCode;

    public InvalidOrderQueryException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }

    public enum ErrorCode {
        NULL_QUERY,
        BLANK_QUERY,
        OVERSIZED_QUERY,
        INVALID_CITY
    }
}
