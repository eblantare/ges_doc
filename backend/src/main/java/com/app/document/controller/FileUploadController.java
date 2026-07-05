// backend/src/main/java/com/app/document/controller/FileUploadController.java
package com.app.document.controller;

import com.app.document.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@ControllerAdvice
public class FileUploadController {

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaxUploadSizeExceeded() {
        return ResponseEntity.badRequest()
                .body(ApiResponse.error("Le fichier est trop volumineux. Taille maximale : 50 MB", 400));
    }
}