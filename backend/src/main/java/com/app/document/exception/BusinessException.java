// backend/src/main/java/com/app/document/exception/BusinessException.java
package com.app.document.exception;

public class BusinessException extends RuntimeException {

    public BusinessException(String message) {
        super(message);
    }

    public BusinessException(String message, Throwable cause) {
        super(message, cause);
    }
}