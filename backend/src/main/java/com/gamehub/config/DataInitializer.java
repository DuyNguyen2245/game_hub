package com.gamehub.config;

import com.gamehub.user.entity.Role;
import com.gamehub.user.entity.User;
import com.gamehub.user.entity.UserStatus;
import com.gamehub.user.repository.RoleRepository;
import com.gamehub.user.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Tự động kiểm tra và khởi tạo các role cùng tài khoản mặc định khi ứng dụng khởi động.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final String LEGACY_PLACEHOLDER_HASH =
            "$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        // 1. Đảm bảo 3 role tồn tại
        Role adminRole = roleRepository.findByRoleCode("ADMIN").orElseGet(() -> {
            Role r = new Role();
            r.setRoleCode("ADMIN");
            r.setRoleName("Quản trị viên");
            r.setDescription("Quản lý toàn bộ hệ thống");
            return roleRepository.save(r);
        });

        Role staffRole = roleRepository.findByRoleCode("STAFF").orElseGet(() -> {
            Role r = new Role();
            r.setRoleCode("STAFF");
            r.setRoleName("Nhân viên");
            r.setDescription("Xử lý đơn hàng, kho và hỗ trợ");
            return roleRepository.save(r);
        });

        Role customerRole = roleRepository.findByRoleCode("CUSTOMER").orElseGet(() -> {
            Role r = new Role();
            r.setRoleCode("CUSTOMER");
            r.setRoleName("Khách hàng");
            r.setDescription("Mua và sử dụng sản phẩm trên website");
            return roleRepository.save(r);
        });

        // 2. Tự động đổi toàn bộ hash placeholder mẫu từ SQL sang BCrypt thật của "matkhau123"
        String realSeedHash = passwordEncoder.encode("matkhau123");
        List<User> allUsers = userRepository.findAll();
        for (User u : allUsers) {
            if (LEGACY_PLACEHOLDER_HASH.equals(u.getPasswordHash())) {
                u.setPasswordHash(realSeedHash);
                userRepository.save(u);
            }
        }

        // 3. Tài khoản khách mẫu nguyenvana@example.com (chỉ giữ quyền CUSTOMER)
        User customer = userRepository.findByEmailIgnoreCase("nguyenvana@example.com")
                .orElseGet(() -> {
                    User u = new User();
                    u.setEmail("nguyenvana@example.com");
                    u.setFullName("Nguyễn Văn A");
                    u.setPhone("0912345678");
                    u.setPasswordHash(realSeedHash);
                    u.setUserStatus(UserStatus.ACTIVE);
                    return u;
                });
        customer.getRoles().clear();
        customer.getRoles().add(customerRole);
        userRepository.save(customer);

        // 4. Tài khoản admin@gamehub.com (quyền ADMIN, matkhau123)
        User admin = userRepository.findByEmailIgnoreCase("admin@gamehub.com")
                .orElseGet(() -> {
                    User u = new User();
                    u.setEmail("admin@gamehub.com");
                    u.setFullName("Administrator");
                    u.setPhone("0900000001");
                    u.setPasswordHash(realSeedHash);
                    u.setUserStatus(UserStatus.ACTIVE);
                    return u;
                });
        admin.setPasswordHash(realSeedHash);
        admin.setUserStatus(UserStatus.ACTIVE);
        admin.getRoles().clear();
        admin.getRoles().add(adminRole);
        userRepository.save(admin);

        // 5. Tài khoản staff@gamehub.com (quyền STAFF, matkhau123)
        User staff = userRepository.findByEmailIgnoreCase("staff@gamehub.com")
                .orElseGet(() -> {
                    User u = new User();
                    u.setEmail("staff@gamehub.com");
                    u.setFullName("Nhân viên Hỗ trợ");
                    u.setPhone("0901000001");
                    u.setPasswordHash(realSeedHash);
                    u.setUserStatus(UserStatus.ACTIVE);
                    return u;
                });
        staff.setPasswordHash(realSeedHash);
        staff.setUserStatus(UserStatus.ACTIVE);
        staff.getRoles().clear();
        staff.getRoles().add(staffRole);
        userRepository.save(staff);
    }
}
