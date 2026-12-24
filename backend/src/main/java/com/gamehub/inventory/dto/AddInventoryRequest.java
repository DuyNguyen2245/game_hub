package com.gamehub.inventory.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AddInventoryRequest(
        @NotNull(message = "ID sản phẩm không được để trống")
        Long productId,

        @Size(max = 80, message = "Mã kho tối đa 80 ký tự")
        String inventoryCode,

        @Size(max = 200, message = "Tài khoản tối đa 200 ký tự")
        String accountUsername,

        @Size(max = 200, message = "Mật khẩu tối đa 200 ký tự")
        String accountPassword,

        @Size(max = 200, message = "Email tối đa 200 ký tự")
        String accountEmail,

        @Size(max = 200, message = "Mật khẩu email tối đa 200 ký tự")
        String accountEmailPassword,

        String secretPayload,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String displayNote
) {}
