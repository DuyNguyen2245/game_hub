package com.gamehub.payment.service;

import com.gamehub.payment.dto.PaymentResponse;
import com.gamehub.payment.dto.VietQrWebhookRequest;
import com.gamehub.payment.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Chủ động gọi API SePay (my.sepay.vn/userapi) để đồng bộ biến động số dư BIDV
 * mà không cần mở port / ngrok trên localhost.
 */
@Service
public class SePaySyncService {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;
    private final RestClient restClient;

    @Value("${app.sepay.api-token:}")
    private String sepayApiToken;

    @Value("${app.sepay.api-key:}")
    private String sepayApiKey;

    @Value("${app.sepay.account-number:4552765771}")
    private String accountNumber;

    public SePaySyncService(PaymentService paymentService, PaymentRepository paymentRepository) {
        this.paymentService = paymentService;
        this.paymentRepository = paymentRepository;
        this.restClient = RestClient.create();
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> syncRecentTransactions() {
        String token = (sepayApiToken != null && !sepayApiToken.isBlank()) ? sepayApiToken.trim()
                : (sepayApiKey != null ? sepayApiKey.trim() : "");

        if (token.isBlank()) {
            throw new IllegalArgumentException("Chưa cấu hình SEPAY_API_TOKEN (lấy trong my.sepay.vn -> Cấu hình API) ở application.yml.");
        }

        String url = "https://my.sepay.vn/userapi/transactions/list?account_number="
                + accountNumber.trim() + "&limit=20";

        Map<String, Object> response = restClient.get()
                .uri(url)
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .body(Map.class);

        if (response == null || !(response.get("transactions") instanceof List<?> txList)) {
            return Map.of("checked", 0, "matched", 0);
        }

        int checked = 0;
        int matched = 0;

        for (Object obj : txList) {
            if (!(obj instanceof Map<?, ?> rawTx)) continue;
            checked++;

            Object amountObj = rawTx.get("amount_in");
            BigDecimal amountIn = BigDecimal.ZERO;
            if (amountObj != null) {
                try {
                    amountIn = new BigDecimal(String.valueOf(amountObj).trim());
                } catch (NumberFormatException ignored) {
                    continue;
                }
            }
            if (amountIn.compareTo(BigDecimal.ZERO) <= 0) continue;

            String txId = String.valueOf(rawTx.get("id"));
            String providerTxCode = "SEPAY-" + txId;
            if (paymentRepository.findByProviderTransactionCode(providerTxCode).isPresent()) {
                continue;
            }

            String rawCode = rawTx.get("code") != null ? String.valueOf(rawTx.get("code")) : "";
            String rawContent = rawTx.get("transaction_content") != null
                    ? String.valueOf(rawTx.get("transaction_content"))
                    : "";
            String content = (rawCode + " " + rawContent).trim();
            if (content.isBlank()) continue;

            try {
                PaymentResponse res = paymentService.handleVietQrWebhook(
                        new VietQrWebhookRequest(providerTxCode, amountIn, content, null)
                );
                if (res != null) {
                    matched++;
                }
            } catch (Exception ignored) {
                // Bỏ qua các giao dịch ngân hàng cá nhân không thuộc đơn hàng / nạp ví GameHub
            }
        }

        return Map.of("checked", checked, "matched", matched);
    }
}
