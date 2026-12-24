package com.gamehub.payment.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.gamehub.common.api.ApiResponse;
import com.gamehub.payment.dto.OrderPaymentRequest;
import com.gamehub.payment.dto.PaymentResponse;
import com.gamehub.payment.dto.SePayWebhookRequest;
import com.gamehub.payment.service.PaymentService;
import com.gamehub.payment.service.SePaySyncService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final SePaySyncService sePaySyncService;

    @Value("${app.sepay.api-key:}")
    private String sepayApiKey;

    @Value("${app.sepay.account-number:4552765771}")
    private String sepayAccountNumber;

    public PaymentController(PaymentService paymentService, SePaySyncService sePaySyncService) {
        this.paymentService = paymentService;
        this.sePaySyncService = sePaySyncService;
    }

    @PostMapping("/wallet")
    public ApiResponse<PaymentResponse> payByWallet(
            Authentication authentication,
            @Valid @RequestBody OrderPaymentRequest request) {
        return ApiResponse.success("Thanh toán bằng ví nội bộ thành công!",
                paymentService.payOrderByWallet(authentication.getName(), request.orderId()));
    }

    @PostMapping("/qr/confirm")
    public ApiResponse<PaymentResponse> confirmQr(
            Authentication authentication,
            @Valid @RequestBody OrderPaymentRequest request) {
        return ApiResponse.success("Đã ghi nhận thông tin chuyển khoản QR! Đơn hàng đang chờ xác nhận.",
                paymentService.confirmDirectQr(authentication.getName(), request.orderId()));
    }

    @PostMapping("/webhook/sepay")
    public ApiResponse<PaymentResponse> sePayWebhook(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody SePayWebhookRequest request) {
        if (sepayApiKey != null && !sepayApiKey.isBlank()) {
            String expected = "Apikey " + sepayApiKey.trim();
            if (authorization == null || (!authorization.trim().equals(expected) && !authorization.trim().equals(sepayApiKey.trim()))) {
                throw new AccessDeniedException("SePay API Key không hợp lệ.");
            }
        }
        if (request.accountNumber() != null && !request.accountNumber().isBlank()
                && sepayAccountNumber != null && !sepayAccountNumber.isBlank()
                && !request.accountNumber().trim().equals(sepayAccountNumber.trim())) {
            return ApiResponse.success("Bỏ qua giao dịch không thuộc tài khoản đích.", null);
        }
        PaymentResponse result = paymentService.handleSePayWebhook(request);
        if (result == null) {
            return ApiResponse.success("Bỏ qua giao dịch tiền ra hoặc số tiền không hợp lệ.", null);
        }
        return ApiResponse.success("Xử lý webhook SePay thành công.", result);
    }

    @PostMapping("/sepay/sync")
    public ApiResponse<Map<String, Object>> syncSePayTransactions() {
        Map<String, Object> summary = sePaySyncService.syncRecentTransactions();
        return ApiResponse.success("Đã kiểm tra giao dịch ngân hàng từ SePay.", summary);
    }
}
