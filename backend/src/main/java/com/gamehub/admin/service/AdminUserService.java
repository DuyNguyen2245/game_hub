package com.gamehub.admin.service;

import com.gamehub.admin.dto.AdminCreateUserRequest;
import com.gamehub.admin.dto.AdminUpdateUserRequest;
import com.gamehub.admin.dto.AdminWalletAdjustRequest;
import com.gamehub.admin.dto.UserResponse;
import com.gamehub.common.api.PageResponse;
import com.gamehub.common.exception.ResourceNotFoundException;
import com.gamehub.user.entity.Role;
import com.gamehub.user.entity.User;
import com.gamehub.user.entity.UserStatus;
import com.gamehub.user.repository.RoleRepository;
import com.gamehub.user.repository.UserRepository;
import com.gamehub.wallet.dto.WalletTransactionResponse;
import com.gamehub.wallet.entity.Wallet;
import com.gamehub.wallet.repository.WalletRepository;
import com.gamehub.wallet.service.WalletService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminUserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final WalletRepository walletRepository;
    private final WalletService walletService;
    private final PasswordEncoder passwordEncoder;

    @PersistenceContext
    private EntityManager entityManager;

    public AdminUserService(UserRepository userRepository,
                            RoleRepository roleRepository,
                            WalletRepository walletRepository,
                            WalletService walletService,
                            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.walletRepository = walletRepository;
        this.walletService = walletService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getUsers(String keyword, String status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50), Sort.by("userId").descending());

        UserStatus userStatus = null;
        if (status != null && !status.isBlank()) {
            try {
                userStatus = UserStatus.valueOf(status.trim().toUpperCase());
            } catch (IllegalArgumentException ignored) { }
        }

        Page<User> users = userRepository.searchUsers(
                keyword != null && !keyword.isBlank() ? keyword.trim() : null,
                userStatus,
                pageable);

        List<Long> userIds = users.getContent().stream().map(User::getUserId).toList();
        Map<Long, BigDecimal> balanceMap = new HashMap<>();
        if (!userIds.isEmpty()) {
            for (Wallet w : walletRepository.findByUser_UserIdIn(userIds)) {
                balanceMap.put(w.getUser().getUserId(), w.getBalance());
            }
        }

        return PageResponse.from(users.map(u -> UserResponse.from(u, balanceMap.getOrDefault(u.getUserId(), BigDecimal.ZERO))));
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
        return toResponseWithBalance(user);
    }

    @Transactional
    public UserResponse createUser(AdminCreateUserRequest request, String currentAdminEmail) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email '" + email + "' đã tồn tại trong hệ thống.");
        }

        String phone = (request.phone() != null && !request.phone().isBlank()) ? request.phone().trim() : null;
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new IllegalArgumentException("Số điện thoại '" + phone + "' đã được sử dụng.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(phone);
        user.setUserStatus(parseUserStatus(request.userStatus(), UserStatus.ACTIVE));

        List<String> roleCodes = (request.roles() == null || request.roles().isEmpty())
                ? List.of("CUSTOMER")
                : request.roles();
        for (String code : roleCodes) {
            Role role = roleRepository.findByRoleCode(code.trim().toUpperCase())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy vai trò: " + code));
            user.getRoles().add(role);
        }

        User saved = userRepository.save(user);
        walletService.getOrCreateWalletByUserId(saved.getUserId());

        if (request.initialBalance() != null && request.initialBalance().compareTo(BigDecimal.ZERO) > 0) {
            walletService.adjustBalanceByAdmin(
                    saved.getUserId(),
                    "ADD",
                    request.initialBalance(),
                    currentAdminEmail,
                    "Số dư khởi tạo khi Admin tạo tài khoản"
            );
        }

        return toResponseWithBalance(saved);
    }

    @Transactional
    public UserResponse updateUser(Long id, AdminUpdateUserRequest request, String currentAdminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCaseAndUserIdNot(email, id)) {
            throw new IllegalArgumentException("Email '" + email + "' đã thuộc về tài khoản khác.");
        }

        String phone = (request.phone() != null && !request.phone().isBlank()) ? request.phone().trim() : null;
        if (phone != null && userRepository.existsByPhoneAndUserIdNot(phone, id)) {
            throw new IllegalArgumentException("Số điện thoại '" + phone + "' đã thuộc về tài khoản khác.");
        }

        boolean isSelf = user.getEmail().equalsIgnoreCase(currentAdminEmail);

        if (request.userStatus() != null && !request.userStatus().isBlank()) {
            UserStatus nextStatus = parseUserStatus(request.userStatus(), user.getUserStatus());
            if (isSelf && nextStatus != UserStatus.ACTIVE) {
                throw new IllegalArgumentException("Không thể tự khóa tài khoản đang đăng nhập!");
            }
            user.setUserStatus(nextStatus);
        }

        if (request.roles() != null && !request.roles().isEmpty()) {
            List<String> normalizedRoles = request.roles().stream()
                    .map(r -> r.trim().toUpperCase())
                    .distinct()
                    .toList();
            if (isSelf && !normalizedRoles.contains("ADMIN")) {
                throw new IllegalArgumentException("Không thể tự gỡ quyền ADMIN khỏi tài khoản đang đăng nhập!");
            }
            user.getRoles().clear();
            for (String code : normalizedRoles) {
                Role role = roleRepository.findByRoleCode(code)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy vai trò: " + code));
                user.getRoles().add(role);
            }
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl().isBlank() ? null : request.avatarUrl().trim());
        }

        if (request.newPassword() != null && !request.newPassword().isBlank()) {
            if (request.newPassword().length() < 6) {
                throw new IllegalArgumentException("Mật khẩu mới phải có ít nhất 6 ký tự.");
            }
            user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        }

        User saved = userRepository.save(user);
        return toResponseWithBalance(saved);
    }

    @Transactional
    public void deleteUser(Long id, String currentAdminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        if (user.getEmail().equalsIgnoreCase(currentAdminEmail)) {
            throw new IllegalArgumentException("Không thể tự xóa tài khoản đang đăng nhập!");
        }

        long orderCount = ((Number) entityManager.createNativeQuery("SELECT COUNT(*) FROM orders WHERE user_id = :uid")
                .setParameter("uid", id).getSingleResult()).longValue();
        long paymentCount = ((Number) entityManager.createNativeQuery("SELECT COUNT(*) FROM payments WHERE user_id = :uid")
                .setParameter("uid", id).getSingleResult()).longValue();

        if (orderCount > 0 || paymentCount > 0) {
            throw new IllegalArgumentException(
                    "Tài khoản này đã phát sinh " + orderCount + " đơn hàng / " + paymentCount
                    + " giao dịch thanh toán nên không thể xóa vĩnh viễn. Vui lòng dùng nút 'Khóa TK' để vô hiệu hóa!"
            );
        }

        // Xóa sạch dữ liệu phụ thuộc không liên quan tới đơn hàng trước khi xóa user
        entityManager.createNativeQuery("DELETE FROM cart_items WHERE cart_id IN (SELECT cart_id FROM carts WHERE user_id = :uid)")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM carts WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM favorites WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM reviews WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("UPDATE support_tickets SET assigned_staff_id = NULL WHERE assigned_staff_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM ticket_messages WHERE sender_user_id = :uid OR ticket_id IN (SELECT ticket_id FROM support_tickets WHERE user_id = :uid)")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM support_tickets WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM coupon_redemptions WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM wallet_transactions WHERE wallet_id IN (SELECT wallet_id FROM wallets WHERE user_id = :uid)")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM wallets WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM user_roles WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
        entityManager.createNativeQuery("DELETE FROM users WHERE user_id = :uid")
                .setParameter("uid", id).executeUpdate();
    }

    @Transactional
    public UserResponse updateUserStatus(Long id, String status, String currentAdminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        if (user.getEmail().equalsIgnoreCase(currentAdminEmail)) {
            throw new IllegalArgumentException("Không thể tự thay đổi trạng thái tài khoản của chính mình!");
        }

        user.setUserStatus(parseUserStatus(status, null));

        User saved = userRepository.save(user);
        return toResponseWithBalance(saved);
    }

    @Transactional
    public UserResponse updateUserRoles(Long id, List<String> roleCodes) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        user.getRoles().clear();
        for (String code : roleCodes) {
            Role role = roleRepository.findByRoleCode(code.trim().toUpperCase())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy vai trò: " + code));
            user.getRoles().add(role);
        }

        User saved = userRepository.save(user);
        return toResponseWithBalance(saved);
    }

    @Transactional
    public UserResponse adjustUserWallet(Long id, AdminWalletAdjustRequest request, String currentAdminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        walletService.adjustBalanceByAdmin(id, request.mode(), request.amount(), currentAdminEmail, request.note());
        return toResponseWithBalance(user);
    }

    @Transactional(readOnly = true)
    public PageResponse<WalletTransactionResponse> getUserWalletTransactions(Long id, int page, int size) {
        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy người dùng.");
        }
        return walletService.getTransactionsByUserId(id, page, size);
    }

    private UserResponse toResponseWithBalance(User user) {
        BigDecimal balance = walletRepository.findByUser_UserId(user.getUserId())
                .map(Wallet::getBalance)
                .orElse(BigDecimal.ZERO);
        return UserResponse.from(user, balance);
    }

    private UserStatus parseUserStatus(String status, UserStatus defaultStatus) {
        if (status == null || status.isBlank()) {
            if (defaultStatus != null) return defaultStatus;
            throw new IllegalArgumentException("Trạng thái người dùng không hợp lệ (ACTIVE, LOCKED, PENDING_VERIFICATION).");
        }
        try {
            return UserStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Trạng thái người dùng không hợp lệ (ACTIVE, LOCKED, PENDING_VERIFICATION).");
        }
    }
}
