package com.gamehub.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProductResourceRequest(
        @NotBlank(message = "Mã loại tài nguyên không được để trống")
        @Size(max = 60, message = "Mã tài nguyên tối đa 60 ký tự")
        String key,

        @NotBlank(message = "Tên tài nguyên không được để trống")
        @Size(max = 100, message = "Tên tài nguyên tối đa 100 ký tự")
        String label,

        @NotBlank(message = "Giá trị tài nguyên không được để trống")
        @Size(max = 500, message = "Giá trị tài nguyên tối đa 500 ký tự")
        String value,

        Integer sortOrder
) {}
