package com.energymarket.exception;

public class BidWindowClosedException extends RuntimeException {
    public BidWindowClosedException(String message) {
        super(message);
    }
}
