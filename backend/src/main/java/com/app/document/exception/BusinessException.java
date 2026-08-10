package com.app.document.exception;

import lombok.Getter;
import lombok.Setter;

import java.util.Map;

@Getter
@Setter
public class BusinessException extends RuntimeException {

    private Map<String, String> data;

    public BusinessException(String message) {
        super(message);
    }

    public BusinessException(String message, Map<String, String> data) {
        super(message);
        this.data = data;
    }
}