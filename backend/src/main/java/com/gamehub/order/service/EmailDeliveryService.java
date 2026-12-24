package com.gamehub.order.service;

import com.gamehub.order.dto.OrderItemResponse;
import com.gamehub.order.dto.OrderResponse;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
public class EmailDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(EmailDeliveryService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    public EmailDeliveryService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public boolean isConfigured() {
        return mailSenderProvider.getIfAvailable() != null
                && mailHost != null && !mailHost.isBlank()
                && mailUsername != null && !mailUsername.isBlank();
    }

    /**
     * Gửi email bàn giao key / tài khoản mật khẩu cho khách hàng.
     * Nếu throwOnError = false (tự động khi hoàn tất đơn), lỗi SMTP chỉ log warning để không làm hỏng giao dịch.
     */
    public void sendOrderSecrets(String recipientEmail, String customerName, OrderResponse order, boolean throwOnError) {
        if (recipientEmail == null || recipientEmail.isBlank()) {
            if (throwOnError) {
                throw new IllegalArgumentException("Đơn hàng chưa có email người nhận.");
            }
            return;
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailHost == null || mailHost.isBlank() || mailUsername == null || mailUsername.isBlank()) {
            String msg = "Chưa cấu hình SMTP (MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD) nên chưa gửi được email tới " + recipientEmail;
            log.warn(msg);
            if (throwOnError) {
                throw new IllegalArgumentException(msg);
            }
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(mailUsername);
            helper.setTo(recipientEmail);
            helper.setSubject("[GameHub] Bàn giao Key / Tài khoản đơn hàng " + order.orderCode());
            helper.setText(buildHtmlContent(customerName, order), true);

            mailSender.send(message);
            log.info("Đã gửi email bàn giao đơn {} tới {}", order.orderCode(), recipientEmail);
        } catch (MessagingException | RuntimeException e) {
            log.error("Gửi email bàn giao đơn {} thất bại: {}", order.orderCode(), e.getMessage());
            if (throwOnError) {
                throw new IllegalArgumentException("Gửi email thất bại: " + e.getMessage());
            }
        }
    }

    private String buildHtmlContent(String customerName, OrderResponse order) {
        StringBuilder sb = new StringBuilder();
        sb.append("<div style='font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;'>");
        sb.append("<div style='background: #1668ff; color: #ffffff; padding: 16px 20px;'>");
        sb.append("<h2 style='margin: 0; font-size: 18px;'>🎮 GameHub · Bàn giao sản phẩm số</h2>");
        sb.append("<p style='margin: 4px 0 0; font-size: 13px; opacity: 0.9;'>Mã đơn hàng: <strong>").append(escapeHtml(order.orderCode())).append("</strong></p>");
        sb.append("</div>");
        sb.append("<div style='padding: 20px; color: #0f172a; font-size: 14px; line-height: 1.6;'>");
        sb.append("<p>Xin chào <strong>").append(escapeHtml(customerName != null ? customerName : "Quý khách")).append("</strong>,</p>");
        sb.append("<p>Đơn hàng <strong>").append(escapeHtml(order.orderCode())).append("</strong> của bạn đã hoàn tất. Dưới đây là thông tin Key / Tài khoản &amp; Mật khẩu đã bàn giao:</p>");

        for (OrderItemResponse item : order.items()) {
            sb.append("<div style='background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px;'>");
            sb.append("<div style='font-weight: 700; margin-bottom: 6px;'>")
              .append(escapeHtml(item.productName()))
              .append(" (SL: ").append(item.quantity()).append(")</div>");

            List<String> secrets = item.deliveredItems();
            if (secrets == null || secrets.isEmpty()) {
                sb.append("<div style='color: #b45309; font-size: 13px;'>Chưa có dữ liệu bàn giao trong kho.</div>");
            } else {
                int idx = 1;
                for (String sec : secrets) {
                    sb.append("<div style='background: #ffffff; border: 1px dashed #94a3b8; border-radius: 6px; padding: 8px 10px; margin-top: 6px; font-family: monospace; font-size: 13px; color: #1d4ed8;'>");
                    sb.append("<strong>#").append(idx++).append(":</strong> ").append(escapeHtml(sec));
                    sb.append("</div>");
                }
            }
            sb.append("</div>");
        }

        sb.append("<p style='font-size: 12px; color: #64748b; margin-top: 16px;'>Lưu ý bảo mật: Nếu sản phẩm là tài khoản game, vui lòng đăng nhập và đổi mật khẩu / thông tin bảo mật ngay sau khi nhận.</p>");
        sb.append("</div></div>");
        return sb.toString();
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
