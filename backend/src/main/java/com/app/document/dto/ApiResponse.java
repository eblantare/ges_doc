package com.app.document.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ApiResponse<T> {
    private boolean success;
    private String message;
    private T data;
    private int statusCode;

    public static <T> ApiResponse<T> success(T data, String message) {
        return new ApiResponse<>(true, message, data, 200);
    }

    public static <T> ApiResponse<T> error(String message, int statusCode) {
        return new ApiResponse<>(false, message, null, statusCode);
    }

    // 🔥 NOUVELLE MÉTHODE AJOUTÉE (Ne supprimez rien de ce qui existe)
    public static <T> ApiResponse<T> error(String message, int statusCode, T data) {
        return new ApiResponse<>(false, message, data, statusCode);
    }
}