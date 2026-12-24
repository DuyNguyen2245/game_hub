export interface GameFilterMeta {
  charTitle: string;
  weaponTitle: string;
  placeholder: string;
  gemsLabel: string;
}

export interface FacetVisualInfo {
  name: string;
  imageUrl: string;
  fallbackUrl: string;
  accent: string;
}

const GAME_META_MAP: Record<string, GameFilterMeta> = {
  'genshin-impact': {
    charTitle: 'Nhân vật 5★ (Genshin Impact)',
    weaponTitle: 'Vũ khí / Kiếm 5★',
    placeholder: 'Gõ tên để tìm nhanh, vd: Raiden, Furina, Ayaka, Trượng Hộ Ma...',
    gemsLabel: 'Nguyên Thạch'
  },
  'wuthering-waves': {
    charTitle: 'Resonator 5★ (Wuthering Waves)',
    weaponTitle: 'Vũ khí / Trấn 5★',
    placeholder: 'Gõ tên để tìm nhanh, vd: Jinhsi, Changli, Camellya, Shorekeeper...',
    gemsLabel: 'Astrite'
  },
  'honkai-star-rail': {
    charTitle: 'Nhân vật 5★ (Honkai: Star Rail)',
    weaponTitle: 'Nón Ánh Sáng 5★',
    placeholder: 'Gõ tên để tìm nhanh, vd: Acheron, Firefly, Feixiao, Robin...',
    gemsLabel: 'Ngọc Ánh Sao'
  },
  'zenless-zone-zero': {
    charTitle: 'Agent Rank S (Zenless Zone Zero)',
    weaponTitle: 'W-Engine Rank S',
    placeholder: 'Gõ tên để tìm nhanh, vd: Miyabi, Ellen Joe, Jane Doe, Caesar...',
    gemsLabel: 'Polychrome'
  },
  'fate-grand-order': {
    charTitle: 'Servant SSR (5★)',
    weaponTitle: 'Craft Essence / Trang bị',
    placeholder: 'Gõ tên để tìm nhanh, vd: Castoria, Oberon, Morgan, Koyanskaya...',
    gemsLabel: 'Saint Quartz'
  },
  'arknights': {
    charTitle: 'Operator 6★ (Arknights)',
    weaponTitle: 'Module / Trang bị',
    placeholder: 'Gõ tên để tìm nhanh, vd: Wisadel, Texas Alter, Mlynar, Surtr...',
    gemsLabel: 'Orundum'
  },
  'azur-lane': {
    charTitle: 'Chiến hạm UR (Azur Lane)',
    weaponTitle: 'Trang bị UR',
    placeholder: 'Gõ tên để tìm nhanh, vd: New Jersey, Shinano, Musashi, Vanguard...',
    gemsLabel: 'Gems'
  },
  'valorant': {
    charTitle: 'Đặc vụ',
    weaponTitle: 'Skin Súng & Dao VIP (VALORANT)',
    placeholder: 'Gõ tên để tìm nhanh, vd: Kuronami Vandal, Prime, RGX Katana...',
    gemsLabel: 'VP'
  }
};

const CHARACTER_IMAGES: Record<string, { url: string; accent: string }> = {
  // Genshin Impact (Official Enka Network UI Icons)
  'raiden shogun': { url: 'https://enka.network/ui/UI_AvatarIcon_Shougun.png', accent: '#a855f7' },
  'furina': { url: 'https://enka.network/ui/UI_AvatarIcon_Furina.png', accent: '#38bdf8' },
  'ayaka': { url: 'https://enka.network/ui/UI_AvatarIcon_Ayaka.png', accent: '#67e8f9' },
  'shenhe': { url: 'https://enka.network/ui/UI_AvatarIcon_Shenhe.png', accent: '#7dd3fc' },
  'kazuha': { url: 'https://enka.network/ui/UI_AvatarIcon_Kazuha.png', accent: '#34d399' },
  'kokomi': { url: 'https://enka.network/ui/UI_AvatarIcon_Kokomi.png', accent: '#60a5fa' },
  'hu tao': { url: 'https://enka.network/ui/UI_AvatarIcon_Hutao.png', accent: '#f97316' },
  'yelan': { url: 'https://enka.network/ui/UI_AvatarIcon_Yelan.png', accent: '#2563eb' },
  'zhongli': { url: 'https://enka.network/ui/UI_AvatarIcon_Zhongli.png', accent: '#eab308' },
  'neuvillette': { url: 'https://enka.network/ui/UI_AvatarIcon_Neuvillette.png', accent: '#3b82f6' },
  'baizhu': { url: 'https://enka.network/ui/UI_AvatarIcon_Baizhuer.png', accent: '#22c55e' },
  'arlecchino': { url: 'https://enka.network/ui/UI_AvatarIcon_Arlecchino.png', accent: '#ef4444' },
  'nahida': { url: 'https://enka.network/ui/UI_AvatarIcon_Nahida.png', accent: '#4ade80' },
  'venti': { url: 'https://enka.network/ui/UI_AvatarIcon_Venti.png', accent: '#2dd4bf' },
  'xiao': { url: 'https://enka.network/ui/UI_AvatarIcon_Xiao.png', accent: '#14b8a6' },
  'xianyun': { url: 'https://enka.network/ui/UI_AvatarIcon_Liuyun.png', accent: '#10b981' },
  'navia': { url: 'https://enka.network/ui/UI_AvatarIcon_Navia.png', accent: '#facc15' },
  'chiori': { url: 'https://enka.network/ui/UI_AvatarIcon_Chiori.png', accent: '#f59e0b' },
  'alhaitham': { url: 'https://enka.network/ui/UI_AvatarIcon_Alhatham.png', accent: '#16a34a' },
  'kuki shinobu': { url: 'https://enka.network/ui/UI_AvatarIcon_Shinobu.png', accent: '#9333ea' },

  // Honkai: Star Rail (Official StarRailRes Icons)
  'acheron': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1308.png', accent: '#9333ea' },
  'jiaoqiu': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1218.png', accent: '#f97316' },
  'aventurine': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1304.png', accent: '#eab308' },
  'sparkle': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1306.png', accent: '#f43f5e' },
  'firefly': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1310.png', accent: '#34d399' },
  'ruan mei': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1303.png', accent: '#38bdf8' },
  'lingsha': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1222.png', accent: '#fb7185' },
  'hmc': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/8006.png', accent: '#f59e0b' },
  'feixiao': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1220.png', accent: '#2dd4bf' },
  'robin': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1309.png', accent: '#c084fc' },
  'topaz': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1112.png', accent: '#f97316' },
  'kafka': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1005.png', accent: '#a855f7' },
  'black swan': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1307.png', accent: '#8b5cf6' },
  'huohuo': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1217.png', accent: '#4ade80' },
  'sunday': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1313.png', accent: '#fde047' },
  'jing yuan': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/character/1204.png', accent: '#f59e0b' },

  // Wuthering Waves (Hakush.in UI Icons)
  'jinhsi': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_23_UI.webp', accent: '#facc15' },
  'changli': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_24_UI.webp', accent: '#ef4444' },
  'jiyan': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_11_UI.webp', accent: '#10b981' },
  'yinlin': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_17_UI.webp', accent: '#a855f7' },
  'zhezhi': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_25_UI.webp', accent: '#38bdf8' },
  'xiangli yao': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_26_UI.webp', accent: '#8b5cf6' },
  'shorekeeper': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_28_UI.webp', accent: '#60a5fa' },
  'camellya': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_29_UI.webp', accent: '#f43f5e' },
  'verina': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_3_UI.webp', accent: '#fde047' },
  'sanhua': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_7_UI.webp', accent: '#67e8f9' },
  'carlotta': { url: 'https://api.hakush.in/ww/UI/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_30_UI.webp', accent: '#fb7185' },

  // Fate/Grand Order (Atlas Academy NA Faces)
  'castoria': { url: 'https://static.atlasacademy.io/NA/Faces/f_5045000.png', accent: '#38bdf8' },
  'oberon': { url: 'https://static.atlasacademy.io/NA/Faces/f_2800100.png', accent: '#6366f1' },
  'morgan': { url: 'https://static.atlasacademy.io/NA/Faces/f_7040000.png', accent: '#60a5fa' },
  'koyanskaya': { url: 'https://static.atlasacademy.io/NA/Faces/f_6042000.png', accent: '#f43f5e' },
  'melusine': { url: 'https://static.atlasacademy.io/NA/Faces/f_3048000.png', accent: '#3b82f6' }
};

const WEAPON_IMAGES: Record<string, { url: string; accent: string }> = {
  // Genshin Impact 5* Weapons (Enka Network)
  'ánh sáng đêm sương mù': { url: 'https://enka.network/ui/UI_EquipIcon_Sword_Narukami.png', accent: '#a855f7' },
  'trượng hộ ma': { url: 'https://enka.network/ui/UI_EquipIcon_Pole_Homa.png', accent: '#ef4444' },
  'đoạn thảo trường đao': { url: 'https://enka.network/ui/UI_EquipIcon_Pole_Narukami.png', accent: '#9333ea' },
  'nhược thủy': { url: 'https://enka.network/ui/UI_EquipIcon_Bow_Kirin.png', accent: '#3b82f6' },
  'nghi thức dòng chảy vĩnh hằng': { url: 'https://enka.network/ui/UI_EquipIcon_Catalyst_Iudex.png', accent: '#38bdf8' },
  'lời thề tự do cổ xưa': { url: 'https://enka.network/ui/UI_EquipIcon_Sword_Widsith.png', accent: '#2dd4bf' },
  'hình thái xích nguyệt': { url: 'https://enka.network/ui/UI_EquipIcon_Pole_BloodMoon.png', accent: '#dc2626' },
  'bàn nham kết lục': { url: 'https://enka.network/ui/UI_EquipIcon_Sword_Morax.png', accent: '#10b981' },
  'hòa phác diên': { url: 'https://enka.network/ui/UI_EquipIcon_Pole_Morax.png', accent: '#14b8a6' },
  'dư âm tiếng hạc': { url: 'https://enka.network/ui/UI_EquipIcon_Catalyst_MountainGale.png', accent: '#34d399' },
  'phán quyết': { url: 'https://enka.network/ui/UI_EquipIcon_Claymore_GoldenVerdict.png', accent: '#eab308' },
  'ánh lá phán quyết': { url: 'https://enka.network/ui/UI_EquipIcon_Sword_Ayus.png', accent: '#22c55e' },
  'cõi mộng ngàn đêm': { url: 'https://enka.network/ui/UI_EquipIcon_Catalyst_Ayus.png', accent: '#4ade80' },
  'hủy diệt': { url: 'https://enka.network/ui/UI_EquipIcon_Pole_Santika.png', accent: '#67e8f9' },

  // HSR 5* Light Cones (StarRailRes)
  'dọc theo bờ biển đã qua': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23024.png', accent: '#a855f7' },
  'vô số mùa xuân ấy': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23029.png', accent: '#f97316' },
  'giấc mộng nên dừng ở đâu': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23025.png', accent: '#34d399' },
  'tôi trong gương ngày ấy': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23019.png', accent: '#38bdf8' },
  'ta sẽ đi săn': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23031.png', accent: '#2dd4bf' },
  'sắc đêm rực sáng': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23026.png', accent: '#c084fc' },
  'vận mệnh không công bằng': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23023.png', accent: '#eab308' },
  'chỉ cần chờ đợi': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23006.png', accent: '#9333ea' },
  'tái tạo ký ức': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23022.png', accent: '#8b5cf6' },
  'chuyến bay trở về mặt đất': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23034.png', accent: '#facc15' },
  'trước bình minh': { url: 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon/light_cone/23010.png', accent: '#f59e0b' }
};

const PALETTES: [string, string][] = [
  ['#312e81', '#7c3aed'],
  ['#0f172a', '#0284c7'],
  ['#4c1d95', '#db2777'],
  ['#064e3b', '#059669'],
  ['#78350f', '#d97706'],
  ['#7f1d1d', '#dc2626'],
  ['#1e3a8a', '#2563eb']
];

export function getGameFilterMeta(gameSlug?: string, gameName?: string): GameFilterMeta {
  if (gameSlug && GAME_META_MAP[gameSlug]) {
    return GAME_META_MAP[gameSlug];
  }
  return {
    charTitle: `Nhân vật nổi bật${gameName ? ' (' + gameName + ')' : ''}`,
    weaponTitle: 'Vũ khí / Trang bị nổi bật',
    placeholder: 'Gõ tên nhân vật hoặc vũ khí để tìm nhanh...',
    gemsLabel: 'Gems'
  };
}

function normalizeLookupKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+(c\d+|e\d+|s\d+|m\d+|np\d+)$/i, '')
    .trim();
}

export function buildGachaPortraitFallback(name: string, kind: 'character' | 'weapon'): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
  }
  const [c1, c2] = PALETTES[Math.abs(hash) % PALETTES.length];
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.length >= 2
    ? (words[0][0] + words[1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();

  const glyph = kind === 'weapon'
    ? `<path d="M46 14 L50 18 L24 44 L16 48 L20 40 Z" fill="rgba(255,255,255,0.22)"/><text x="32" y="37" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="16" fill="#ffffff">${escapeSvg(initials)}</text>`
    : `<circle cx="32" cy="26" r="14" fill="rgba(255,255,255,0.16)"/><text x="32" y="33" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="19" fill="#ffffff">${escapeSvg(initials)}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="8" fill="url(#g)"/>
    ${glyph}
    <rect x="0" y="52" width="64" height="12" fill="rgba(15,23,42,0.55)"/>
    <text x="32" y="61" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="700" fill="#fde047">★★★★★</text>
  </svg>`;

  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function escapeSvg(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function resolveFacetVisual(name: string, kind: 'character' | 'weapon'): FacetVisualInfo {
  const key = normalizeLookupKey(name);
  const map = kind === 'character' ? CHARACTER_IMAGES : WEAPON_IMAGES;
  const hit = map[key];
  const fallbackUrl = buildGachaPortraitFallback(name, kind);

  return {
    name,
    imageUrl: hit ? hit.url : fallbackUrl,
    fallbackUrl,
    accent: hit ? hit.accent : '#38bdf8'
  };
}
