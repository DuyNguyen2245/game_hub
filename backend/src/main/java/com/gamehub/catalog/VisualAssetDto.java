package com.gamehub.catalog;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class VisualAssetDto {

    public record Response(
            Long id,
            String gameSlug,
            String assetKind,
            String itemName,
            String normalizedKey,
            String imageUrl
    ) {}

    public record RosterItem(
            String name,
            String imageUrl
    ) {}

    public static class UpsertRequest {
        @NotBlank(message = "Thiếu mã game (gameSlug).")
        @Size(max = 120)
        private String gameSlug;

        @NotBlank(message = "Thiếu loại tài nguyên (CHARACTER hoặc WEAPON).")
        private String assetKind;

        @NotBlank(message = "Thiếu tên nhân vật hoặc vũ khí.")
        @Size(max = 160)
        private String itemName;

        @NotBlank(message = "Thiếu đường dẫn ảnh.")
        @Size(max = 600)
        private String imageUrl;

        public String getGameSlug() { return gameSlug; }
        public void setGameSlug(String gameSlug) { this.gameSlug = gameSlug; }

        public String getAssetKind() { return assetKind; }
        public void setAssetKind(String assetKind) { this.assetKind = assetKind; }

        public String getItemName() { return itemName; }
        public void setItemName(String itemName) { this.itemName = itemName; }

        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    }
}
