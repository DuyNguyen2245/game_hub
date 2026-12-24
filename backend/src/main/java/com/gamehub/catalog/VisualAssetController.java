package com.gamehub.catalog;

import com.gamehub.common.api.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class VisualAssetController {

    private final VisualAssetService visualAssetService;

    public VisualAssetController(VisualAssetService visualAssetService) {
        this.visualAssetService = visualAssetService;
    }

    @GetMapping("/api/visual-assets")
    public ApiResponse<List<VisualAssetDto.Response>> getVisualAssets(
            @RequestParam(required = false) String gameSlug) {
        return ApiResponse.success("Lấy kho ảnh nhân vật / vũ khí thành công.",
                visualAssetService.listAssets(gameSlug));
    }

    @GetMapping("/api/visual-assets/roster")
    public ApiResponse<List<VisualAssetDto.RosterItem>> getExternalRoster(
            @RequestParam String gameSlug,
            @RequestParam(defaultValue = "CHARACTER") String kind) {
        return ApiResponse.success("Lấy toàn bộ danh sách nhân vật / vũ khí thành công.",
                visualAssetService.fetchExternalRoster(gameSlug, kind));
    }

    @PostMapping("/api/admin/visual-assets")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<VisualAssetDto.Response> upsertVisualAsset(
            @Valid @RequestBody VisualAssetDto.UpsertRequest request) {
        return ApiResponse.success("Đã lưu ảnh nhân vật / vũ khí tùy chỉnh.",
                visualAssetService.upsertAsset(request));
    }

    @DeleteMapping("/api/admin/visual-assets/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> deleteVisualAsset(@PathVariable Long id) {
        visualAssetService.deleteAsset(id);
        return ApiResponse.success("Đã xóa ảnh tùy chỉnh.");
    }
}
