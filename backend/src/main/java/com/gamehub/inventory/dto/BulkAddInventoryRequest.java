package com.gamehub.inventory.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record BulkAddInventoryRequest(
        @NotNull(message = "ID sản phẩm không được để trống")
        Long productId,

        @NotEmpty(message = "Danh sách tài khoản / key không được để trống")
        List<String> secretPayloads,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String displayNote
) {}
