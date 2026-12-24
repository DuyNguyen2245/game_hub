package com.gamehub.payment.service;

import com.gamehub.common.exception.ResourceNotFoundException;
import com.gamehub.order.entity.Order;
import com.gamehub.order.repository.OrderRepository;
import com.gamehub.order.service.OrderService;
import com.gamehub.payment.dto.PaymentResponse;
import com.gamehub.payment.dto.SePayWebhookRequest;
import com.gamehub.payment.dto.VietQrWebhookRequest;
import com.gamehub.payment.entity.Payment;
import com.gamehub.payment.repository.PaymentRepository;
import com.gamehub.user.entity.User;
import com.gamehub.user.repository.UserRepository;
import com.gamehub.wallet.service.WalletService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PaymentService {

    private static final Pattern ORDER_CODE_PATTERN = Pattern.compile("GH-?([A-Z0-9]{6,12})", Pattern.CASE_INSENSITIVE);
    private static final Pattern NAPVI_USER_CODE_PATTERN = Pattern.compile("NAPVI\\s*U(\\d+)\\s*C([A-Z0-9]+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern NAPVI_USER_PATTERN = Pattern.compile("NAPVI\\s*U(\\d+)(?:\\s+[A-Z0-9]+)?\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern NAPVI_PATTERN = Pattern.compile("NAPVI\\s*([A-Z0-9]+)", Pattern.CASE_INSENSITIVE);

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final OrderService orderService;
    private final WalletService walletService;
    private final UserRepository userRepository;

    public PaymentService(PaymentRepository paymentRepository,
                          OrderRepository orderRepository,
                          OrderService orderService,
                          WalletService walletService,
                          UserRepository userRepository) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.orderService = orderService;
        this.walletService = walletService;
        this.userRepository = userRepository;
    }

    /** Thanh toán đơn hàng bằng Ví nội bộ: trừ ví -> lưu Payment PAID -> hoàn tất đơn & bàn giao kho. */
    @Transactional
    public PaymentResponse payOrderByWallet(String email, Long orderId) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        Order order = orderRepository.findByOrderIdAndUser_UserId(orderId, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng."));

        if (!"PENDING_PAYMENT".equals(order.getOrderStatus())) {
            throw new IllegalArgumentException("Đơn hàng không ở trạng thái chờ thanh toán.");
        }

        BigDecimal newBalance = walletService.debitForOrder(
                user.getUserId(),
                order.getOrderId(),
                order.getTotalAmount(),
                "Thanh toán đơn hàng " + order.getOrderCode()
        );

        Payment payment = new Payment();
        payment.setUser(user);
        payment.setOrderId(order.getOrderId());
        payment.setPaymentPurpose("ORDER");
        payment.setPaymentMethod("OTHER");
        payment.setProviderName("INTERNAL_WALLET");
        payment.setProviderTransactionCode("WALLET-" + order.getOrderCode());
        payment.setAmount(order.getTotalAmount());
        payment.setPaymentStatus("PAID");
        payment.setPaidAt(LocalDateTime.now());
        Payment savedPayment = paymentRepository.save(payment);

        // Chuyển đơn sang COMPLETED -> tự động đổi kho RESERVED -> SOLD và bàn giao key
        orderService.updateOrderStatus(order.getOrderId(), "COMPLETED");

        return new PaymentResponse(
                savedPayment.getPaymentId(),
                order.getOrderId(),
                savedPayment.getPaymentPurpose(),
                savedPayment.getPaymentMethod(),
                savedPayment.getPaymentStatus(),
                savedPayment.getAmount(),
                newBalance,
                savedPayment.getPaidAt()
        );
    }

    /** Ghi nhận khách xác nhận đã chuyển khoản BIDV VietQR (chờ webhook hoặc admin đối soát). */
    @Transactional
    public PaymentResponse confirmDirectQr(String email, Long orderId) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        Order order = orderRepository.findByOrderIdAndUser_UserId(orderId, user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng."));

        if (!"PENDING_PAYMENT".equals(order.getOrderStatus())) {
            throw new IllegalArgumentException("Đơn hàng không ở trạng thái chờ thanh toán.");
        }

        Payment payment = paymentRepository.findTopByOrderIdOrderByCreatedAtDesc(orderId)
                .orElseGet(() -> {
                    Payment p = new Payment();
                    p.setUser(user);
                    p.setOrderId(order.getOrderId());
                    p.setPaymentPurpose("ORDER");
                    p.setPaymentMethod("BANK_TRANSFER");
                    p.setProviderName("BIDV_VIETQR_4552765771");
                    p.setAmount(order.getTotalAmount());
                    p.setPaymentStatus("PENDING");
                    return paymentRepository.save(p);
                });

        return new PaymentResponse(
                payment.getPaymentId(),
                order.getOrderId(),
                payment.getPaymentPurpose(),
                payment.getPaymentMethod(),
                payment.getPaymentStatus(),
                payment.getAmount(),
                null,
                payment.getPaidAt()
        );
    }

    /** Webhook tự động khớp giao dịch chuyển khoản BIDV VietQR (đối chiếu orderCode hoặc NAPVI). */
    @Transactional
    public PaymentResponse handleVietQrWebhook(VietQrWebhookRequest request) {
        Optional<Payment> existing = paymentRepository.findByProviderTransactionCode(request.transactionCode().trim());
        if (existing.isPresent()) {
            Payment p = existing.get();
            return new PaymentResponse(
                    p.getPaymentId(), p.getOrderId(), p.getPaymentPurpose(),
                    p.getPaymentMethod(), p.getPaymentStatus(), p.getAmount(), null, p.getPaidAt()
            );
        }

        String content = request.content().trim();
        Matcher orderMatcher = ORDER_CODE_PATTERN.matcher(content);

        if (orderMatcher.find()) {
            String orderCode = "GH-" + orderMatcher.group(1).toUpperCase();
            Order order = orderRepository.findByOrderCode(orderCode)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderCode));

            if (!"PENDING_PAYMENT".equals(order.getOrderStatus())) {
                throw new IllegalArgumentException("Đơn hàng " + orderCode + " đã được xử lý trước đó.");
            }
            if (request.amount().compareTo(order.getTotalAmount()) < 0) {
                throw new IllegalArgumentException("Số tiền chuyển khoản (" + request.amount() + ") nhỏ hơn tổng đơn (" + order.getTotalAmount() + ").");
            }

            Payment payment = new Payment();
            payment.setUser(order.getUser());
            payment.setOrderId(order.getOrderId());
            payment.setPaymentPurpose("ORDER");
            payment.setPaymentMethod("BANK_TRANSFER");
            payment.setProviderName("BIDV_VIETQR_4552765771");
            payment.setProviderTransactionCode(request.transactionCode().trim());
            payment.setAmount(request.amount());
            payment.setPaymentStatus("PAID");
            payment.setPaidAt(LocalDateTime.now());
            Payment saved = paymentRepository.save(payment);

            // Tự động chuyển đơn sang COMPLETED -> đổi kho RESERVED -> SOLD và bàn giao key
            orderService.updateOrderStatus(order.getOrderId(), "COMPLETED");

            return new PaymentResponse(
                    saved.getPaymentId(), order.getOrderId(), saved.getPaymentPurpose(),
                    saved.getPaymentMethod(), saved.getPaymentStatus(), saved.getAmount(), null, saved.getPaidAt()
            );
        }

        Long resolvedUserId = request.userId();

        Matcher napViUserCodeMatcher = NAPVI_USER_CODE_PATTERN.matcher(content);
        if (resolvedUserId == null && napViUserCodeMatcher.find()) {
            Long candidateId = Long.parseLong(napViUserCodeMatcher.group(1));
            if (userRepository.existsById(candidateId)) {
                resolvedUserId = candidateId;
            }
        }

        Matcher napViUserMatcher = NAPVI_USER_PATTERN.matcher(content);
        if (resolvedUserId == null && napViUserMatcher.find()) {
            Long candidateId = Long.parseLong(napViUserMatcher.group(1));
            if (userRepository.existsById(candidateId)) {
                resolvedUserId = candidateId;
            }
        }

        Matcher napViMatcher = NAPVI_PATTERN.matcher(content);
        boolean hasNapVi = napViUserCodeMatcher.find(0) || napViUserMatcher.find(0) || napViMatcher.find();
        if (hasNapVi && resolvedUserId == null && napViMatcher.find(0)) {
            resolvedUserId = walletService.findPendingUserIdByKeyword(napViMatcher.group(1));
        }

        if (hasNapVi && resolvedUserId != null) {
            final Long targetUserId = resolvedUserId;
            User user = userRepository.findById(targetUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + targetUserId));

            Payment payment = new Payment();
            payment.setUser(user);
            payment.setOrderId(null);
            payment.setPaymentPurpose("WALLET_TOPUP");
            payment.setPaymentMethod("BANK_TRANSFER");
            payment.setProviderName("BIDV_VIETQR_4552765771");
            payment.setProviderTransactionCode(request.transactionCode().trim());
            payment.setAmount(request.amount());
            payment.setPaymentStatus("PAID");
            payment.setPaidAt(LocalDateTime.now());
            Payment saved = paymentRepository.save(payment);

            BigDecimal newBalance = walletService.creditFromWebhook(
                    user.getUserId(),
                    saved.getPaymentId(),
                    request.amount(),
                    "WEBHOOK-" + request.transactionCode().trim(),
                    "Nạp ví tự động qua BIDV VietQR (" + content + ")"
            );

            return new PaymentResponse(
                    saved.getPaymentId(), null, saved.getPaymentPurpose(),
                    saved.getPaymentMethod(), saved.getPaymentStatus(), saved.getAmount(), newBalance, saved.getPaidAt()
            );
        }

        throw new IllegalArgumentException("Không khớp được mã đơn hàng (GH-...) hoặc thông tin nạp ví (NAPVI) từ nội dung: " + content);
    }

    /** Xử lý Webhook thật từ SePay (đọc biến động số dư BIDV). */
    @Transactional
    public PaymentResponse handleSePayWebhook(SePayWebhookRequest sePay) {
        if (sePay == null || !"in".equalsIgnoreCase(sePay.transferType())) {
            return null;
        }
        if (sePay.transferAmount() == null || sePay.transferAmount().compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }

        String mergedContent = String.join(" ",
                sePay.code() != null ? sePay.code() : "",
                sePay.content() != null ? sePay.content() : "",
                sePay.description() != null ? sePay.description() : ""
        ).trim();

        String txCode = "SEPAY-" + (sePay.id() != null ? sePay.id()
                : (sePay.referenceCode() != null ? sePay.referenceCode() : System.currentTimeMillis()));

        VietQrWebhookRequest normalized = new VietQrWebhookRequest(
                txCode,
                sePay.transferAmount(),
                mergedContent,
                null
        );
        return handleVietQrWebhook(normalized);
    }
}
