package com.gamehub.wallet.service;

import com.gamehub.common.api.PageResponse;
import com.gamehub.common.exception.ResourceNotFoundException;
import com.gamehub.user.entity.User;
import com.gamehub.user.repository.UserRepository;
import com.gamehub.wallet.dto.WalletResponse;
import com.gamehub.wallet.dto.WalletTopupRequest;
import com.gamehub.wallet.dto.WalletTransactionResponse;
import com.gamehub.wallet.entity.Wallet;
import com.gamehub.wallet.entity.WalletTransaction;
import com.gamehub.wallet.repository.WalletRepository;
import com.gamehub.wallet.repository.WalletTransactionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public WalletService(WalletRepository walletRepository,
                         WalletTransactionRepository transactionRepository,
                         UserRepository userRepository) {
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Wallet getOrCreateWalletByEmail(String email) {
        return walletRepository.findByUser_EmailIgnoreCase(email)
                .orElseGet(() -> {
                    User user = userRepository.findByEmailIgnoreCase(email)
                            .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
                    return walletRepository.save(new Wallet(user));
                });
    }

    @Transactional
    public Wallet getOrCreateWalletByUserId(Long userId) {
        return walletRepository.findByUser_UserId(userId)
                .orElseGet(() -> {
                    User user = userRepository.findById(userId)
                            .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
                    return walletRepository.save(new Wallet(user));
                });
    }

    @Transactional
    public WalletResponse getWalletSummary(String email) {
        Wallet wallet = getOrCreateWalletByEmail(email);
        return new WalletResponse(
                wallet.getWalletId(),
                wallet.getUser().getUserId(),
                wallet.getBalance(),
                wallet.getUpdatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<WalletTransactionResponse> getTransactions(String email, int page, int size) {
        Wallet wallet = getOrCreateWalletByEmail(email);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50));
        Page<WalletTransaction> txs = transactionRepository.findByWallet_WalletIdOrderByCreatedAtDesc(wallet.getWalletId(), pageable);
        return PageResponse.from(txs.map(WalletTransactionResponse::from));
    }

    @Transactional
    public WalletResponse topup(String email, WalletTopupRequest request) {
        Wallet wallet = getOrCreateWalletByEmail(email);
        String ref = (request.referenceCode() != null && !request.referenceCode().isBlank())
                ? request.referenceCode().trim()
                : "TOPUP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        String idempotencyKey = "TOPUP-" + wallet.getWalletId() + "-" + ref;
        if (transactionRepository.existsByIdempotencyKey(idempotencyKey)) {
            throw new IllegalArgumentException("Yêu cầu nạp tiền này đã được ghi nhận trước đó.");
        }

        // Chỉ ghi nhận giao dịch ở trạng thái PENDING, KHÔNG cộng tiền trước khi webhook/đối soát xác nhận
        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setTransactionType("TOPUP");
        tx.setDirection("CREDIT");
        tx.setAmount(request.amount());
        tx.setBalanceAfter(wallet.getBalance());
        tx.setTransactionStatus("PENDING");
        tx.setIdempotencyKey(idempotencyKey);
        tx.setDescription("Chờ xác nhận nạp tiền ví qua BIDV VietQR (" + ref + ")");
        transactionRepository.save(tx);

        return new WalletResponse(wallet.getWalletId(), wallet.getUser().getUserId(), wallet.getBalance(), wallet.getUpdatedAt());
    }

    @Transactional
    public BigDecimal debitForOrder(Long userId, Long orderId, BigDecimal amount, String description) {
        Wallet wallet = getOrCreateWalletByUserId(userId);
        if (wallet.getBalance().compareTo(amount) < 0) {
            throw new IllegalArgumentException("Số dư ví nội bộ không đủ. Vui lòng nạp thêm tiền qua mã QR!");
        }

        String idempotencyKey = "ORDER-PAY-" + orderId;
        if (transactionRepository.existsByIdempotencyKey(idempotencyKey)) {
            throw new IllegalArgumentException("Đơn hàng này đã được thanh toán bằng ví trước đó.");
        }

        BigDecimal newBalance = wallet.getBalance().subtract(amount);
        wallet.setBalance(newBalance);
        walletRepository.save(wallet);

        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setOrderId(orderId);
        tx.setTransactionType("ORDER_PAYMENT");
        tx.setDirection("DEBIT");
        tx.setAmount(amount);
        tx.setBalanceAfter(newBalance);
        tx.setTransactionStatus("SUCCESS");
        tx.setIdempotencyKey(idempotencyKey);
        tx.setDescription(description);
        transactionRepository.save(tx);

        return newBalance;
    }

    @Transactional
    public BigDecimal creditFromWebhook(Long userId, Long paymentId, BigDecimal amount, String idempotencyKey, String description) {
        if (transactionRepository.existsByIdempotencyKey(idempotencyKey)) {
            return getOrCreateWalletByUserId(userId).getBalance();
        }

        Wallet wallet = getOrCreateWalletByUserId(userId);
        BigDecimal newBalance = wallet.getBalance().add(amount);
        wallet.setBalance(newBalance);
        walletRepository.save(wallet);

        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setPaymentId(paymentId);
        tx.setTransactionType("TOPUP");
        tx.setDirection("CREDIT");
        tx.setAmount(amount);
        tx.setBalanceAfter(newBalance);
        tx.setTransactionStatus("SUCCESS");
        tx.setIdempotencyKey(idempotencyKey);
        tx.setDescription(description);
        transactionRepository.save(tx);

        return newBalance;
    }

    @Transactional(readOnly = true)
    public PageResponse<WalletTransactionResponse> getTransactionsByUserId(Long userId, int page, int size) {
        Wallet wallet = walletRepository.findByUser_UserId(userId).orElse(null);
        if (wallet == null) {
            return PageResponse.from(Page.empty());
        }
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50));
        Page<WalletTransaction> txs = transactionRepository.findByWallet_WalletIdOrderByCreatedAtDesc(wallet.getWalletId(), pageable);
        return PageResponse.from(txs.map(WalletTransactionResponse::from));
    }

    @Transactional
    public WalletResponse adjustBalanceByAdmin(Long userId, String mode, BigDecimal amount, String adminEmail, String note) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Số tiền không hợp lệ.");
        }

        String normalizedMode = mode == null ? "" : mode.trim().toUpperCase();
        Wallet wallet = getOrCreateWalletByUserId(userId);
        BigDecimal currentBalance = wallet.getBalance() != null ? wallet.getBalance() : BigDecimal.ZERO;

        BigDecimal newBalance;
        BigDecimal txAmount;
        String direction;

        switch (normalizedMode) {
            case "ADD" -> {
                if (amount.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalArgumentException("Số tiền cộng thêm phải lớn hơn 0.");
                }
                newBalance = currentBalance.add(amount);
                txAmount = amount;
                direction = "CREDIT";
            }
            case "SUBTRACT" -> {
                if (amount.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalArgumentException("Số tiền trừ đi phải lớn hơn 0.");
                }
                if (currentBalance.compareTo(amount) < 0) {
                    throw new IllegalArgumentException("Số dư hiện tại không đủ để trừ số tiền này.");
                }
                newBalance = currentBalance.subtract(amount);
                txAmount = amount;
                direction = "DEBIT";
            }
            case "SET" -> {
                newBalance = amount;
                BigDecimal diff = newBalance.subtract(currentBalance);
                if (diff.compareTo(BigDecimal.ZERO) == 0) {
                    return new WalletResponse(wallet.getWalletId(), wallet.getUser().getUserId(), currentBalance, wallet.getUpdatedAt());
                }
                txAmount = diff.abs();
                direction = diff.compareTo(BigDecimal.ZERO) > 0 ? "CREDIT" : "DEBIT";
            }
            default -> throw new IllegalArgumentException("Loại điều chỉnh không hợp lệ (chỉ hỗ trợ ADD, SUBTRACT, SET).");
        }

        wallet.setBalance(newBalance);
        walletRepository.save(wallet);

        String cleanNote = (note != null && !note.isBlank())
                ? note.trim()
                : ("Admin (" + adminEmail + ") điều chỉnh số dư [" + normalizedMode + "]");

        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setTransactionType("ADJUSTMENT");
        tx.setDirection(direction);
        tx.setAmount(txAmount);
        tx.setBalanceAfter(newBalance);
        tx.setTransactionStatus("SUCCESS");
        tx.setIdempotencyKey("ADMIN-ADJ-" + userId + "-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase());
        tx.setDescription(cleanNote);
        transactionRepository.save(tx);

        return new WalletResponse(wallet.getWalletId(), wallet.getUser().getUserId(), newBalance, wallet.getUpdatedAt());
    }

    @Transactional(readOnly = true)
    public Long findPendingUserIdByKeyword(String keyword) {
        if (keyword == null || keyword.isBlank()) return null;
        return transactionRepository
                .findTopByTransactionStatusAndDescriptionContainingIgnoreCaseOrderByCreatedAtDesc("PENDING", keyword.trim())
                .map(tx -> tx.getWallet().getUser().getUserId())
                .orElse(null);
    }
}
