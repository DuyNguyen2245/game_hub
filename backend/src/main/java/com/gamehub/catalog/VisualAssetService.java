package com.gamehub.catalog;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class VisualAssetService {

    private static final Logger log = LoggerFactory.getLogger(VisualAssetService.class);
    private final JdbcTemplate jdbcTemplate;
    private final RestClient restClient = RestClient.create();
    private final Map<String, List<VisualAssetDto.RosterItem>> rosterCache = new ConcurrentHashMap<>();

    public VisualAssetService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void ensureTableExists() {
        try {
            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS visual_catalog_assets (
                  asset_id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                  game_slug      VARCHAR(120) NOT NULL,
                  asset_kind     ENUM('CHARACTER','WEAPON') NOT NULL,
                  item_name      VARCHAR(160) NOT NULL,
                  normalized_key VARCHAR(160) NOT NULL,
                  image_url      VARCHAR(600) NOT NULL,
                  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  UNIQUE KEY uk_visual_asset (game_slug, asset_kind, normalized_key),
                  INDEX idx_visual_asset_game (game_slug, asset_kind)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """);
        } catch (Exception ex) {
            log.warn("Không thể tự khởi tạo bảng visual_catalog_assets: {}", ex.getMessage());
        }
    }

    public List<VisualAssetDto.Response> listAssets(String gameSlug) {
        if (gameSlug != null && !gameSlug.isBlank()) {
            return jdbcTemplate.query(
                    """
                    SELECT asset_id, game_slug, asset_kind, item_name, normalized_key, image_url
                    FROM visual_catalog_assets
                    WHERE game_slug = ?
                    ORDER BY updated_at DESC, asset_id DESC
                    """,
                    (rs, rowNum) -> new VisualAssetDto.Response(
                            rs.getLong("asset_id"),
                            rs.getString("game_slug"),
                            rs.getString("asset_kind"),
                            rs.getString("item_name"),
                            rs.getString("normalized_key"),
                            rs.getString("image_url")
                    ),
                    gameSlug.trim().toLowerCase(Locale.ROOT)
            );
        }
        return jdbcTemplate.query(
                """
                SELECT asset_id, game_slug, asset_kind, item_name, normalized_key, image_url
                FROM visual_catalog_assets
                ORDER BY updated_at DESC, asset_id DESC
                """,
                (rs, rowNum) -> new VisualAssetDto.Response(
                        rs.getLong("asset_id"),
                        rs.getString("game_slug"),
                        rs.getString("asset_kind"),
                        rs.getString("item_name"),
                        rs.getString("normalized_key"),
                        rs.getString("image_url")
                )
        );
    }

    public VisualAssetDto.Response upsertAsset(VisualAssetDto.UpsertRequest req) {
        String slug = req.getGameSlug().trim().toLowerCase(Locale.ROOT);
        String kind = normalizeKind(req.getAssetKind());
        String itemName = req.getItemName().trim();
        String normKey = normalizeLookupKey(itemName);
        String imageUrl = req.getImageUrl().trim();

        if (normKey.isEmpty()) {
            throw new IllegalArgumentException("Tên nhân vật / vũ khí không hợp lệ.");
        }

        jdbcTemplate.update(
                """
                INSERT INTO visual_catalog_assets (game_slug, asset_kind, item_name, normalized_key, image_url)
                VALUES (?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                  item_name = VALUES(item_name),
                  image_url = VALUES(image_url),
                  updated_at = CURRENT_TIMESTAMP
                """,
                slug, kind, itemName, normKey, imageUrl
        );

        return jdbcTemplate.queryForObject(
                """
                SELECT asset_id, game_slug, asset_kind, item_name, normalized_key, image_url
                FROM visual_catalog_assets
                WHERE game_slug = ? AND asset_kind = ? AND normalized_key = ?
                LIMIT 1
                """,
                (rs, rowNum) -> new VisualAssetDto.Response(
                        rs.getLong("asset_id"),
                        rs.getString("game_slug"),
                        rs.getString("asset_kind"),
                        rs.getString("item_name"),
                        rs.getString("normalized_key"),
                        rs.getString("image_url")
                ),
                slug, kind, normKey
        );
    }

    public void deleteAsset(Long assetId) {
        jdbcTemplate.update("DELETE FROM visual_catalog_assets WHERE asset_id = ?", assetId);
    }

    /**
     * Lấy toàn bộ danh sách nhân vật / vũ khí kèm ảnh từ Wiki MediaWiki API ở phía server
     * (tránh lỗi CORS trên trình duyệt) và cache lại trong RAM.
     */
    public List<VisualAssetDto.RosterItem> fetchExternalRoster(String gameSlug, String assetKind) {
        if (gameSlug == null || gameSlug.isBlank()) return List.of();
        String slug = gameSlug.trim().toLowerCase(Locale.ROOT);
        String kind = normalizeKind(assetKind);
        String cacheKey = slug + "|" + kind;

        List<VisualAssetDto.RosterItem> cached = rosterCache.get(cacheKey);
        if (cached != null && !cached.isEmpty()) {
            return cached;
        }

        List<WikiSource> sources = resolveWikiSources(slug, kind);
        if (sources.isEmpty()) {
            return List.of();
        }

        Map<String, VisualAssetDto.RosterItem> dedup = new LinkedHashMap<>();
        for (WikiSource src : sources) {
            fetchCategoryMembersWithThumbs(src.apiBase(), src.category(), dedup);
        }

        List<VisualAssetDto.RosterItem> result = new ArrayList<>(dedup.values());
        if (!result.isEmpty()) {
            rosterCache.put(cacheKey, result);
        }
        return result;
    }

    private record WikiSource(String apiBase, String category) {}

    private List<WikiSource> resolveWikiSources(String slug, String kind) {
        boolean isWeapon = "WEAPON".equals(kind);
        return switch (slug) {
            case "wuthering-waves" -> isWeapon
                    ? List.of(
                        new WikiSource("https://wutheringwaves.fandom.com/api.php", "Category:5-Star_Weapons"),
                        new WikiSource("https://wutheringwaves.fandom.com/api.php", "Category:4-Star_Weapons")
                    )
                    : List.of(
                        new WikiSource("https://wutheringwaves.fandom.com/api.php", "Category:Playable_Resonators"),
                        new WikiSource("https://wutheringwaves.fandom.com/api.php", "Category:Resonators")
                    );
            case "zenless-zone-zero" -> isWeapon
                    ? List.of(
                        new WikiSource("https://zenless-zone-zero.fandom.com/api.php", "Category:S-Rank_W-Engines"),
                        new WikiSource("https://zenless-zone-zero.fandom.com/api.php", "Category:A-Rank_W-Engines")
                    )
                    : List.of(
                        new WikiSource("https://zenless-zone-zero.fandom.com/api.php", "Category:Playable_Agents"),
                        new WikiSource("https://zenless-zone-zero.fandom.com/api.php", "Category:Agents")
                    );
            case "honkai-impact-3rd" -> isWeapon
                    ? List.of(
                        new WikiSource("https://honkaiimpact3.fandom.com/api.php", "Category:PRI-ARMs"),
                        new WikiSource("https://honkaiimpact3.fandom.com/api.php", "Category:5-Star_Weapons")
                    )
                    : List.of(
                        new WikiSource("https://honkaiimpact3.fandom.com/api.php", "Category:S-Rank_Battlesuits"),
                        new WikiSource("https://honkaiimpact3.fandom.com/api.php", "Category:A-Rank_Battlesuits")
                    );
            case "punishing-gray-raven" -> isWeapon
                    ? List.of(
                        new WikiSource("https://grayravens.com/w/api.php", "Category:6-Star_Weapons"),
                        new WikiSource("https://grayravens.com/w/api.php", "Category:Weapons")
                    )
                    : List.of(
                        new WikiSource("https://grayravens.com/w/api.php", "Category:S-Rank_Constructs"),
                        new WikiSource("https://grayravens.com/w/api.php", "Category:Constructs")
                    );
            case "arknights-endfield", "endfield" -> isWeapon
                    ? List.of(
                        new WikiSource("https://endfield.fandom.com/api.php", "Category:6-Star_Weapons"),
                        new WikiSource("https://endfield.fandom.com/api.php", "Category:Weapons")
                    )
                    : List.of(
                        new WikiSource("https://endfield.fandom.com/api.php", "Category:Operators")
                    );
            default -> List.of();
        };
    }

    @SuppressWarnings("unchecked")
    private void fetchCategoryMembersWithThumbs(
            String apiBase,
            String categoryTitle,
            Map<String, VisualAssetDto.RosterItem> out) {
        String gcmContinue = null;
        int pagesFetched = 0;
        while (pagesFetched < 4) {
            pagesFetched++;
            try {
                StringBuilder url = new StringBuilder(apiBase)
                        .append("?action=query&generator=categorymembers&gcmtitle=")
                        .append(URLEncoder.encode(categoryTitle, StandardCharsets.UTF_8))
                        .append("&gcmtype=page&gcmlimit=50&prop=pageimages&piprop=thumbnail&pithumbsize=180&format=json");
                if (gcmContinue != null && !gcmContinue.isBlank()) {
                    url.append("&gcmcontinue=").append(URLEncoder.encode(gcmContinue, StandardCharsets.UTF_8));
                }

                Map<String, Object> root = restClient.get()
                        .uri(url.toString())
                        .header("User-Agent", "GameHubCatalogBot/1.0")
                        .retrieve()
                        .body(Map.class);

                if (root == null) break;

                Object queryObj = root.get("query");
                if (queryObj instanceof Map<?, ?> queryMap) {
                    Object pagesObj = queryMap.get("pages");
                    if (pagesObj instanceof Map<?, ?> pagesMap) {
                        for (Object pgVal : pagesMap.values()) {
                            if (!(pgVal instanceof Map<?, ?> pg)) continue;
                            String title = pg.get("title") != null ? String.valueOf(pg.get("title")).trim() : "";
                            String thumb = "";
                            Object thumbObj = pg.get("thumbnail");
                            if (thumbObj instanceof Map<?, ?> thumbMap && thumbMap.get("source") != null) {
                                thumb = String.valueOf(thumbMap.get("source")).trim();
                            }
                            if (title.isEmpty() || thumb.isEmpty()) continue;
                            if (title.contains(":") || title.startsWith("List of ") || title.endsWith("/Gallery") || title.endsWith("/Lore")) {
                                continue;
                            }
                            String key = normalizeLookupKey(title);
                            if (!key.isEmpty() && !out.containsKey(key)) {
                                out.put(key, new VisualAssetDto.RosterItem(title, thumb));
                            }
                        }
                    }
                }

                Object contObj = root.get("continue");
                if (contObj instanceof Map<?, ?> contMap && contMap.get("gcmcontinue") != null) {
                    String next = String.valueOf(contMap.get("gcmcontinue")).trim();
                    if (next.isEmpty()) break;
                    gcmContinue = next;
                } else {
                    break;
                }
            } catch (Exception ex) {
                log.debug("Không thể tải wiki roster {} ({}): {}", apiBase, categoryTitle, ex.getMessage());
                break;
            }
        }
    }

    private String normalizeKind(String raw) {
        String upper = raw == null ? "" : raw.trim().toUpperCase(Locale.ROOT);
        if ("WEAPON".equals(upper) || "WEAPONS".equals(upper)) {
            return "WEAPON";
        }
        return "CHARACTER";
    }

    private String normalizeLookupKey(String raw) {
        if (raw == null) return "";
        return raw.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("\\s*\\([^)]*\\)\\s*", " ")
                .replaceAll("(?i)\\s+(c\\d+|e\\d+|s\\d+|m\\d+|np\\d+|ue\\d+|ss|sss)$", "")
                .replaceAll("\\s+", " ")
                .trim();
    }
}
