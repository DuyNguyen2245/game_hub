package com.gamehub.wallet.controller;

import com.gamehub.common.api.ApiResponse;
import com.gamehub.common.api.PageResponse;
import com.gamehub.wallet.dto.WalletResponse;
import com.gamehub.wallet.dto.WalletTopupRequest;
import com.gamehub.wallet.dto.WalletTransactionResponse;
import com.gamehub.wallet.service.WalletService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @GetMapping
    public ApiResponse<WalletResponse> getWallet(Authentication authentication) {
        return ApiResponse.success("Lấy thông tin ví thành công.",
                walletService.getWalletSummary(authentication.getName()));
    }

    @GetMapping("/transactions")
    public ApiResponse<PageResponse<WalletTransactionResponse>> getTransactions(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Lấy lịch sử giao dịch ví thành công.",
                walletService.getTransactions(authentication.getName(), page, size));
    }

    @PostMapping("/topup")
    public ApiResponse<WalletResponse> topup(
            Authentication authentication,
            @Valid @RequestBody WalletTopupRequest request) {
        return ApiResponse.success("Đã ghi nhận yêu cầu nạp tiền. Số dư sẽ được cộng sau khi xác nhận chuyển khoản thành công!",
                walletService.topup(authentication.getName(), request));
    }
}
