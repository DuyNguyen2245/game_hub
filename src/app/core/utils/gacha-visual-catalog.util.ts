import { API_CONFIG } from '../config/api.config';

export interface GameFilterMeta {
  charTitle: string;
  weaponTitle: string;
  placeholder: string;
  gemsLabel: string;
  hideWeapons?: boolean;
  hideCharacters?: boolean;
}

export interface CustomVisualAsset {
  id: number;
  gameSlug: string;
  assetKind: 'CHARACTER' | 'WEAPON';
  itemName: string;
  normalizedKey: string;
  imageUrl: string;
}

export interface FacetVisualInfo {
  name: string;
  imageUrl: string;
  fallbackUrl: string;
  accent: string;
  isStaticHit?: boolean;
  source?: 'custom' | 'static' | 'live' | 'fallback';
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
  'arknights-endfield': {
    charTitle: 'Operator Endfield 6★',
    weaponTitle: 'Vũ khí 6★',
    placeholder: 'Gõ tên để tìm nhanh, vd: Laevatain, Perlica, Chen Qianyu, Yvonne...',
    gemsLabel: 'Oroberyl'
  },
  'blue-archive': {
    charTitle: 'Học sinh 3★ Meta (Blue Archive)',
    weaponTitle: '',
    placeholder: 'Gõ tên học sinh để tìm nhanh, vd: Mika, Shiroko Terror, Hoshino Armed, Kisaki...',
    gemsLabel: 'Pyroxene',
    hideWeapons: true
  },
  'honkai-impact-3rd': {
    charTitle: 'Valkyrie Rank S (Honkai Impact 3rd)',
    weaponTitle: 'Vũ khí PRI-ARM Trấn',
    placeholder: 'Gõ tên để tìm nhanh, vd: Herrscher of Finality, Songque, Thelema...',
    gemsLabel: 'Crystals'
  },
  'punishing-gray-raven': {
    charTitle: 'Construct Rank S (PGR)',
    weaponTitle: 'Vũ khí 6★ Trấn',
    placeholder: 'Gõ tên để tìm nhanh, vd: Alpha Crimson Weave, Bianca Stigmata, Lamia...',
    gemsLabel: 'Black Cards'
  },
  'valorant': {
    charTitle: '',
    weaponTitle: 'Skin Súng & Dao VIP (VALORANT)',
    placeholder: 'Gõ tên skin để tìm nhanh, vd: Kuronami Vandal, Prime, RGX Katana, Reaver...',
    gemsLabel: 'VP',
    hideCharacters: true
  }
};

const AK_CDN = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar';
const HSR_CDN = 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/icon';
const HSR_RAW = 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master';
const ENKA_GI = 'https://enka.network/ui';
const ZZZ_CDN = 'https://static.wikia.nocookie.net/zenless-zone-zero/images';
const WW_CDN = 'https://static.wikia.nocookie.net/wutheringwaves/images';
const FGO_CDN = 'https://static.atlasacademy.io/NA/Faces';
const BA_STUDENT_CDN = 'https://schaledb.com/images/student/icon';
const AL_CDN = 'https://raw.githubusercontent.com/AzurAPI/azurapi-js-setup/master/images/skins';
const PGR_CDN = 'https://static.wikitide.net/pgrwiki';
const HI3_CDN = 'https://static.wikia.nocookie.net/honkaiimpact3_gamepedia_en/images';
const EF_CDN = 'https://static.wikia.nocookie.net/endfield/images';

const PGR_OFFICIAL_ICON = `${PGR_CDN}/8/8e/Character-CrimsonWeave-Portrait.png`;
const PGR_OFFICIAL_FALLBACK = `${PGR_CDN}/f/f3/Dialogue-CrimsonWeave-Icon.png`;
const BA_OFFICIAL_ICON = `${BA_STUDENT_CDN}/10010.webp`;
const BA_OFFICIAL_FALLBACK = 'https://static.wikia.nocookie.net/blue-archive/images/0/08/Shiroko_Robber_Icon.png';
const HI3_OFFICIAL_ICON = `${HI3_CDN}/f/f3/Herrscher_of_Finality_%28Thumbnail%29.png`;

export function resolveGameCoverUrl(slug?: string, coverUrl?: string, defaultCover = '/images/games/genshin-impact.png'): string {
  if (slug === 'punishing-gray-raven' && (!coverUrl || coverUrl.endsWith('punishing-gray-raven.svg') || coverUrl.includes('mzstatic.com'))) {
    return PGR_OFFICIAL_ICON;
  }
  if (slug === 'blue-archive' && (!coverUrl || coverUrl.endsWith('blue-archive.svg'))) {
    return BA_OFFICIAL_ICON;
  }
  if (slug === 'honkai-impact-3rd' && (!coverUrl || coverUrl.endsWith('honkai-impact-3rd.svg') || coverUrl.endsWith('honkai-impact-3rd.jpg'))) {
    return HI3_OFFICIAL_ICON;
  }
  return coverUrl || defaultCover;
}

export function getGameCoverFallback(slug?: string, defaultCover = '/images/games/genshin-impact.png'): string {
  if (slug === 'punishing-gray-raven') {
    return PGR_OFFICIAL_FALLBACK;
  }
  if (slug === 'blue-archive') {
    return BA_OFFICIAL_FALLBACK;
  }
  if (slug === 'honkai-impact-3rd') {
    return HI3_OFFICIAL_ICON;
  }
  return defaultCover;
}

interface StaticVisualEntry {
  url: string;
  accent: string;
  game: string;
  display: string;
}

const CHARACTER_IMAGES: Record<string, StaticVisualEntry> = {
  // ── Genshin Impact (Official Enka Network UI Icons) ──
  'raiden shogun': { url: `${ENKA_GI}/UI_AvatarIcon_Shougun.png`, accent: '#a855f7', game: 'genshin-impact', display: 'Raiden Shogun' },
  'furina': { url: `${ENKA_GI}/UI_AvatarIcon_Furina.png`, accent: '#38bdf8', game: 'genshin-impact', display: 'Furina' },
  'ayaka': { url: `${ENKA_GI}/UI_AvatarIcon_Ayaka.png`, accent: '#67e8f9', game: 'genshin-impact', display: 'Ayaka' },
  'shenhe': { url: `${ENKA_GI}/UI_AvatarIcon_Shenhe.png`, accent: '#7dd3fc', game: 'genshin-impact', display: 'Shenhe' },
  'kazuha': { url: `${ENKA_GI}/UI_AvatarIcon_Kazuha.png`, accent: '#34d399', game: 'genshin-impact', display: 'Kazuha' },
  'kokomi': { url: `${ENKA_GI}/UI_AvatarIcon_Kokomi.png`, accent: '#60a5fa', game: 'genshin-impact', display: 'Kokomi' },
  'hu tao': { url: `${ENKA_GI}/UI_AvatarIcon_Hutao.png`, accent: '#f97316', game: 'genshin-impact', display: 'Hu Tao' },
  'yelan': { url: `${ENKA_GI}/UI_AvatarIcon_Yelan.png`, accent: '#2563eb', game: 'genshin-impact', display: 'Yelan' },
  'zhongli': { url: `${ENKA_GI}/UI_AvatarIcon_Zhongli.png`, accent: '#eab308', game: 'genshin-impact', display: 'Zhongli' },
  'neuvillette': { url: `${ENKA_GI}/UI_AvatarIcon_Neuvillette.png`, accent: '#3b82f6', game: 'genshin-impact', display: 'Neuvillette' },
  'baizhu': { url: `${ENKA_GI}/UI_AvatarIcon_Baizhuer.png`, accent: '#22c55e', game: 'genshin-impact', display: 'Baizhu' },
  'arlecchino': { url: `${ENKA_GI}/UI_AvatarIcon_Arlecchino.png`, accent: '#ef4444', game: 'genshin-impact', display: 'Arlecchino' },
  'nahida': { url: `${ENKA_GI}/UI_AvatarIcon_Nahida.png`, accent: '#4ade80', game: 'genshin-impact', display: 'Nahida' },
  'venti': { url: `${ENKA_GI}/UI_AvatarIcon_Venti.png`, accent: '#2dd4bf', game: 'genshin-impact', display: 'Venti' },
  'xiao': { url: `${ENKA_GI}/UI_AvatarIcon_Xiao.png`, accent: '#14b8a6', game: 'genshin-impact', display: 'Xiao' },
  'xianyun': { url: `${ENKA_GI}/UI_AvatarIcon_Liuyun.png`, accent: '#10b981', game: 'genshin-impact', display: 'Xianyun' },
  'navia': { url: `${ENKA_GI}/UI_AvatarIcon_Navia.png`, accent: '#facc15', game: 'genshin-impact', display: 'Navia' },
  'chiori': { url: `${ENKA_GI}/UI_AvatarIcon_Chiori.png`, accent: '#f59e0b', game: 'genshin-impact', display: 'Chiori' },
  'alhaitham': { url: `${ENKA_GI}/UI_AvatarIcon_Alhatham.png`, accent: '#16a34a', game: 'genshin-impact', display: 'Alhaitham' },
  'kuki shinobu': { url: `${ENKA_GI}/UI_AvatarIcon_Shinobu.png`, accent: '#9333ea', game: 'genshin-impact', display: 'Kuki Shinobu' },
  'mavuika': { url: `${ENKA_GI}/UI_AvatarIcon_Mavuika.png`, accent: '#ef4444', game: 'genshin-impact', display: 'Mavuika' },
  'citlali': { url: `${ENKA_GI}/UI_AvatarIcon_Citlali.png`, accent: '#67e8f9', game: 'genshin-impact', display: 'Citlali' },
  'xilonen': { url: `${ENKA_GI}/UI_AvatarIcon_Xilonen.png`, accent: '#f59e0b', game: 'genshin-impact', display: 'Xilonen' },
  'clorinde': { url: `${ENKA_GI}/UI_AvatarIcon_Clorinde.png`, accent: '#a855f7', game: 'genshin-impact', display: 'Clorinde' },

  // ── Honkai: Star Rail (Official StarRailRes Icons) ──
  'acheron': { url: `${HSR_CDN}/character/1308.png`, accent: '#9333ea', game: 'honkai-star-rail', display: 'Acheron' },
  'jiaoqiu': { url: `${HSR_CDN}/character/1218.png`, accent: '#f97316', game: 'honkai-star-rail', display: 'Jiaoqiu' },
  'aventurine': { url: `${HSR_CDN}/character/1304.png`, accent: '#eab308', game: 'honkai-star-rail', display: 'Aventurine' },
  'sparkle': { url: `${HSR_CDN}/character/1306.png`, accent: '#f43f5e', game: 'honkai-star-rail', display: 'Sparkle' },
  'firefly': { url: `${HSR_CDN}/character/1310.png`, accent: '#34d399', game: 'honkai-star-rail', display: 'Firefly' },
  'ruan mei': { url: `${HSR_CDN}/character/1303.png`, accent: '#38bdf8', game: 'honkai-star-rail', display: 'Ruan Mei' },
  'lingsha': { url: `${HSR_CDN}/character/1222.png`, accent: '#fb7185', game: 'honkai-star-rail', display: 'Lingsha' },
  'hmc': { url: `${HSR_CDN}/character/8006.png`, accent: '#f59e0b', game: 'honkai-star-rail', display: 'HMC' },
  'feixiao': { url: `${HSR_CDN}/character/1220.png`, accent: '#2dd4bf', game: 'honkai-star-rail', display: 'Feixiao' },
  'robin': { url: `${HSR_CDN}/character/1309.png`, accent: '#c084fc', game: 'honkai-star-rail', display: 'Robin' },
  'topaz': { url: `${HSR_CDN}/character/1112.png`, accent: '#f97316', game: 'honkai-star-rail', display: 'Topaz' },
  'kafka': { url: `${HSR_CDN}/character/1005.png`, accent: '#a855f7', game: 'honkai-star-rail', display: 'Kafka' },
  'black swan': { url: `${HSR_CDN}/character/1307.png`, accent: '#8b5cf6', game: 'honkai-star-rail', display: 'Black Swan' },
  'huohuo': { url: `${HSR_CDN}/character/1217.png`, accent: '#4ade80', game: 'honkai-star-rail', display: 'Huohuo' },
  'sunday': { url: `${HSR_CDN}/character/1313.png`, accent: '#fde047', game: 'honkai-star-rail', display: 'Sunday' },
  'jing yuan': { url: `${HSR_CDN}/character/1204.png`, accent: '#f59e0b', game: 'honkai-star-rail', display: 'Jing Yuan' },

  // ── Wuthering Waves (Verified Direct Static Wikia Fastly CDN Cards) ──
  'jinhsi': { url: `${WW_CDN}/a/a9/Jinhsi_Card.png`, accent: '#facc15', game: 'wuthering-waves', display: 'Jinhsi' },
  'changli': { url: `${WW_CDN}/5/57/Changli_Card.jpg`, accent: '#ef4444', game: 'wuthering-waves', display: 'Changli' },
  'jiyan': { url: `${WW_CDN}/0/0d/Jiyan_Card.png`, accent: '#10b981', game: 'wuthering-waves', display: 'Jiyan' },
  'yinlin': { url: `${WW_CDN}/3/33/Yinlin_Card.jpg`, accent: '#a855f7', game: 'wuthering-waves', display: 'Yinlin' },
  'zhezhi': { url: `${WW_CDN}/f/f0/Zhezhi_Card.png`, accent: '#38bdf8', game: 'wuthering-waves', display: 'Zhezhi' },
  'xiangli yao': { url: `${WW_CDN}/e/e9/Xiangli_Yao_Card.png`, accent: '#8b5cf6', game: 'wuthering-waves', display: 'Xiangli Yao' },
  'shorekeeper': { url: `${WW_CDN}/8/85/Shorekeeper_Card.png`, accent: '#60a5fa', game: 'wuthering-waves', display: 'Shorekeeper' },
  'camellya': { url: `${WW_CDN}/8/8f/Camellya_Card.png`, accent: '#f43f5e', game: 'wuthering-waves', display: 'Camellya' },
  'verina': { url: `${WW_CDN}/a/ab/Verina_Full_Sprite.png`, accent: '#fde047', game: 'wuthering-waves', display: 'Verina' },
  'sanhua': { url: `${WW_CDN}/9/95/Sanhua.jpg`, accent: '#67e8f9', game: 'wuthering-waves', display: 'Sanhua' },
  'calcharo': { url: `${WW_CDN}/e/e5/Calcharo_Card.png`, accent: '#8b5cf6', game: 'wuthering-waves', display: 'Calcharo' },
  'carlotta': { url: `${WW_CDN}/8/8a/Carlotta_Card.png`, accent: '#fb7185', game: 'wuthering-waves', display: 'Carlotta' },

  // ── Arknights (Official ArknightsGameResource Avatar PNGs) ──
  'mlynar': { url: `${AK_CDN}/char_4064_mlynar.png`, accent: '#facc15', game: 'arknights', display: 'Mlynar' },
  'surtr': { url: `${AK_CDN}/char_350_surtr.png`, accent: '#ef4444', game: 'arknights', display: 'Surtr' },
  'texas alter': { url: `${AK_CDN}/char_1028_texas2.png`, accent: '#3b82f6', game: 'arknights', display: 'Texas Alter' },
  'wisadel': { url: `${AK_CDN}/char_1035_wisdel.png`, accent: '#f43f5e', game: 'arknights', display: 'Wisadel' },
  'wišadel': { url: `${AK_CDN}/char_1035_wisdel.png`, accent: '#f43f5e', game: 'arknights', display: 'Wišadel' },
  'eyjafjalla': { url: `${AK_CDN}/char_180_amgoat.png`, accent: '#f97316', game: 'arknights', display: 'Eyjafjalla' },
  'shu': { url: `${AK_CDN}/char_2025_shu.png`, accent: '#34d399', game: 'arknights', display: 'Shu' },
  'skadi alter': { url: `${AK_CDN}/char_1012_skadi2.png`, accent: '#dc2626', game: 'arknights', display: 'Skadi Alter' },
  'virtuosa': { url: `${AK_CDN}/char_245_cello.png`, accent: '#a855f7', game: 'arknights', display: 'Virtuosa' },
  'silverash': { url: `${AK_CDN}/char_172_svrash.png`, accent: '#94a3b8', game: 'arknights', display: 'SilverAsh' },
  'mountain': { url: `${AK_CDN}/char_264_mountain.png`, accent: '#f59e0b', game: 'arknights', display: 'Mountain' },
  'thorns': { url: `${AK_CDN}/char_293_thorns.png`, accent: '#eab308', game: 'arknights', display: 'Thorns' },
  'thorn': { url: `${AK_CDN}/char_293_thorns.png`, accent: '#eab308', game: 'arknights', display: 'Thorns' },

  // ── Arknights: Endfield (Verified Direct Static Wikia Fastly CDN + Wiki.gg) ──
  'laevatain': { url: 'https://endfield.wiki.gg/images/Laevatain_Splash_Art.png', accent: '#f97316', game: 'arknights-endfield', display: 'Laevatain' },
  'perlica': { url: `${EF_CDN}/5/57/Operators_Perlica.png`, accent: '#38bdf8', game: 'arknights-endfield', display: 'Perlica' },
  'chen qianyu': { url: `${EF_CDN}/4/4b/Chen_Qianyu%27s_Token.png`, accent: '#60a5fa', game: 'arknights-endfield', display: 'Chen Qianyu' },
  'yvonne': { url: `${EF_CDN}/3/3c/Yvonne_Splash_Art.webp`, accent: '#ec4899', game: 'arknights-endfield', display: 'Yvonne' },
  'gilberta': { url: `${EF_CDN}/f/f9/Gilberta%27s_Token.png`, accent: '#a855f7', game: 'arknights-endfield', display: 'Gilberta' },
  'ember': { url: 'https://endfield.wiki.gg/images/thumb/Ember_Splash_Art.png/512px-Ember_Splash_Art.png', accent: '#ef4444', game: 'arknights-endfield', display: 'Ember' },

  // ── Blue Archive (Official SchaleDB Student Icons) ──
  'mika': { url: `${BA_STUDENT_CDN}/10059.webp`, accent: '#f472b6', game: 'blue-archive', display: 'Mika' },
  'shiroko terror': { url: `${BA_STUDENT_CDN}/10100.webp`, accent: '#38bdf8', game: 'blue-archive', display: 'Shiroko Terror' },
  'hoshino armed': { url: `${BA_STUDENT_CDN}/10098.webp`, accent: '#fb7185', game: 'blue-archive', display: 'Hoshino Armed' },
  'dress hina': { url: `${BA_STUDENT_CDN}/10086.webp`, accent: '#a855f7', game: 'blue-archive', display: 'Dress Hina' },
  'wakamo': { url: `${BA_STUDENT_CDN}/10033.webp`, accent: '#ef4444', game: 'blue-archive', display: 'Wakamo' },
  'himari': { url: `${BA_STUDENT_CDN}/20019.webp`, accent: '#60a5fa', game: 'blue-archive', display: 'Himari' },
  'ako': { url: `${BA_STUDENT_CDN}/20008.webp`, accent: '#38bdf8', game: 'blue-archive', display: 'Ako' },
  'kisaki': { url: `${BA_STUDENT_CDN}/20038.webp`, accent: '#f59e0b', game: 'blue-archive', display: 'Kisaki' },

  // ── Punishing: Gray Raven (Official GrayRavens WikiTide Icons) ──
  'alpha crimson weave': { url: `${PGR_CDN}/f/f3/Dialogue-CrimsonWeave-Icon.png`, accent: '#38bdf8', game: 'punishing-gray-raven', display: 'Alpha Crimson Weave' },
  'bianca stigmata': { url: `${PGR_CDN}/9/97/Dialogue-Stigmata-Icon.png`, accent: '#facc15', game: 'punishing-gray-raven', display: 'Bianca Stigmata' },
  'lamia': { url: `${PGR_CDN}/thumb/2/2b/Character-LostLullaby-Portrait.png/200px-Character-LostLullaby-Portrait.png`, accent: '#a855f7', game: 'punishing-gray-raven', display: 'Lamia' },
  'qu shukra': { url: `${PGR_CDN}/9/93/Dialogue-Shukra-Icon.png`, accent: '#67e8f9', game: 'punishing-gray-raven', display: 'Qu Shukra' },
  'watanabe epitaph': { url: `${PGR_CDN}/4/4e/Dialogue-Epitaph-Icon.png`, accent: '#f97316', game: 'punishing-gray-raven', display: 'Watanabe Epitaph' },

  // ── Honkai Impact 3rd (Verified Direct Static Wikia Fastly CDN Thumbnails) ──
  'herrscher of finality': { url: `${HI3_CDN}/f/f3/Herrscher_of_Finality_%28Thumbnail%29.png`, accent: '#a855f7', game: 'honkai-impact-3rd', display: 'Herrscher of Finality' },
  'herrscher of origin': { url: `${HI3_CDN}/7/7f/Herrscher_of_Origin_%28Thumbnail%29.png`, accent: '#c084fc', game: 'honkai-impact-3rd', display: 'Herrscher of Origin' },
  'herrscher of truth': { url: `${HI3_CDN}/6/6b/Herrscher_of_Truth_%28Thumbnail%29.png`, accent: '#38bdf8', game: 'honkai-impact-3rd', display: 'Herrscher of Truth' },
  'senadina': { url: `${HI3_CDN}/f/f8/Deepspace_Anchor_-_First_Light_%28Thumbnail%29.png`, accent: '#fb7185', game: 'honkai-impact-3rd', display: 'Senadina' },
  'deepspace anchor': { url: `${HI3_CDN}/f/f8/Deepspace_Anchor_-_First_Light_%28Thumbnail%29.png`, accent: '#fb7185', game: 'honkai-impact-3rd', display: 'Deepspace Anchor' },
  'thelema': { url: `${HI3_CDN}/3/3b/Mad_Pleasure_-_Shadowbringer_%28Thumbnail%29.png`, accent: '#e11d48', game: 'honkai-impact-3rd', display: 'Thelema' },
  'mad pleasure': { url: `${HI3_CDN}/3/3b/Mad_Pleasure_-_Shadowbringer_%28Thumbnail%29.png`, accent: '#e11d48', game: 'honkai-impact-3rd', display: 'Mad Pleasure' },
  'songque': { url: `${HI3_CDN}/4/4f/Jovial_Deception_-_Shadowdimmer_%28Thumbnail%29.png`, accent: '#facc15', game: 'honkai-impact-3rd', display: 'Songque' },
  'jovial deception': { url: `${HI3_CDN}/4/4f/Jovial_Deception_-_Shadowdimmer_%28Thumbnail%29.png`, accent: '#facc15', game: 'honkai-impact-3rd', display: 'Jovial Deception' },

  // ── Zenless Zone Zero (Verified Direct Static Wikia Fastly CDN Agent Portraits) ──
  'ellen joe': { url: `${ZZZ_CDN}/e/e3/Agent_Ellen_Joe_Portrait.png`, accent: '#38bdf8', game: 'zenless-zone-zero', display: 'Ellen Joe' },
  'lycaon': { url: `${ZZZ_CDN}/2/20/Agent_Von_Lycaon_Introduction.png`, accent: '#60a5fa', game: 'zenless-zone-zero', display: 'Lycaon' },
  'von lycaon': { url: `${ZZZ_CDN}/2/20/Agent_Von_Lycaon_Introduction.png`, accent: '#60a5fa', game: 'zenless-zone-zero', display: 'Lycaon' },
  'rina': { url: `${ZZZ_CDN}/4/40/Agent_Alexandrina_Sebastiane_Portrait.png`, accent: '#a855f7', game: 'zenless-zone-zero', display: 'Rina' },
  'alexandrina sebastiane': { url: `${ZZZ_CDN}/4/40/Agent_Alexandrina_Sebastiane_Portrait.png`, accent: '#a855f7', game: 'zenless-zone-zero', display: 'Rina' },
  'grace': { url: `${ZZZ_CDN}/9/9a/Agent_Grace_Howard_Portrait.png`, accent: '#3b82f6', game: 'zenless-zone-zero', display: 'Grace' },
  'grace howard': { url: `${ZZZ_CDN}/9/9a/Agent_Grace_Howard_Portrait.png`, accent: '#3b82f6', game: 'zenless-zone-zero', display: 'Grace' },
  'zhu yuan': { url: `${ZZZ_CDN}/0/07/Agent_Zhu_Yuan_Portrait.png`, accent: '#ec4899', game: 'zenless-zone-zero', display: 'Zhu Yuan' },
  'qingyi': { url: `${ZZZ_CDN}/4/4f/Agent_Qingyi_Portrait.png`, accent: '#2dd4bf', game: 'zenless-zone-zero', display: 'Qingyi' },
  'jane doe': { url: `${ZZZ_CDN}/1/11/Agent_Jane_Doe_Portrait.png`, accent: '#f43f5e', game: 'zenless-zone-zero', display: 'Jane Doe' },
  'caesar king': { url: `${ZZZ_CDN}/b/b8/Agent_Caesar_King_Portrait.png`, accent: '#f59e0b', game: 'zenless-zone-zero', display: 'Caesar King' },
  'burnice': { url: `${ZZZ_CDN}/d/d1/Agent_Burnice_White_Portrait.png`, accent: '#f97316', game: 'zenless-zone-zero', display: 'Burnice' },
  'burnice white': { url: `${ZZZ_CDN}/d/d1/Agent_Burnice_White_Portrait.png`, accent: '#f97316', game: 'zenless-zone-zero', display: 'Burnice' },
  'yanagi': { url: `${ZZZ_CDN}/c/cb/Agent_Tsukishiro_Yanagi_Portrait.png`, accent: '#8b5cf6', game: 'zenless-zone-zero', display: 'Yanagi' },
  'tsukishiro yanagi': { url: `${ZZZ_CDN}/c/cb/Agent_Tsukishiro_Yanagi_Portrait.png`, accent: '#8b5cf6', game: 'zenless-zone-zero', display: 'Yanagi' },
  'lighter': { url: 'https://static.wikia.nocookie.net/topstrongest/images/d/dd/Agent_Lighter_Portrait.png', accent: '#ef4444', game: 'zenless-zone-zero', display: 'Lighter' },
  'miyabi': { url: `${ZZZ_CDN}/d/da/Agent_Hoshimi_Miyabi_Portrait.png`, accent: '#06b6d4', game: 'zenless-zone-zero', display: 'Miyabi' },
  'hoshimi miyabi': { url: `${ZZZ_CDN}/d/da/Agent_Hoshimi_Miyabi_Portrait.png`, accent: '#06b6d4', game: 'zenless-zone-zero', display: 'Miyabi' },

  // ── Azur Lane (Official AzurAPI Ship Thumbnails) ──
  'new jersey': { url: `${AL_CDN}/065/thumbnail.png`, accent: '#3b82f6', game: 'azur-lane', display: 'New Jersey' },
  'shinano': { url: `${AL_CDN}/473/thumbnail.png`, accent: '#a855f7', game: 'azur-lane', display: 'Shinano' },
  'musashi': { url: `${AL_CDN}/564/thumbnail.png`, accent: '#9333ea', game: 'azur-lane', display: 'Musashi' },
  'ulrich von hutten': { url: `${AL_CDN}/539/thumbnail.png`, accent: '#ef4444', game: 'azur-lane', display: 'Ulrich von Hutten' },
  'vanguard': { url: `${AL_CDN}/551/thumbnail.png`, accent: '#eab308', game: 'azur-lane', display: 'Vanguard' },

  // ── Fate/Grand Order (Official Atlas Academy NA Faces) ──
  'castoria': { url: `${FGO_CDN}/f_5045000.png`, accent: '#38bdf8', game: 'fate-grand-order', display: 'Castoria' },
  'oberon': { url: `${FGO_CDN}/f_2800100.png`, accent: '#6366f1', game: 'fate-grand-order', display: 'Oberon' },
  'morgan': { url: `${FGO_CDN}/f_7040000.png`, accent: '#60a5fa', game: 'fate-grand-order', display: 'Morgan' },
  'koyanskaya': { url: `${FGO_CDN}/f_6042000.png`, accent: '#f43f5e', game: 'fate-grand-order', display: 'Koyanskaya' },
  'melusine': { url: `${FGO_CDN}/f_3048000.png`, accent: '#3b82f6', game: 'fate-grand-order', display: 'Melusine' },
  "jeanne d'arc (alter)": { url: `${FGO_CDN}/f_1100300.png`, accent: '#dc2626', game: 'fate-grand-order', display: "Jeanne d'Arc (Alter)" },
  'gilgamesh': { url: `${FGO_CDN}/f_2002000.png`, accent: '#eab308', game: 'fate-grand-order', display: 'Gilgamesh' },
  'merlin': { url: `${FGO_CDN}/f_5008000.png`, accent: '#c084fc', game: 'fate-grand-order', display: 'Merlin' },
  'scáthach-skadi': { url: `${FGO_CDN}/f_5039000.png`, accent: '#a855f7', game: 'fate-grand-order', display: 'Scáthach-Skadi' },
  'okita souji': { url: `${FGO_CDN}/f_1027000.png`, accent: '#fb7185', game: 'fate-grand-order', display: 'Okita Souji' },
  'space ishtar': { url: `${FGO_CDN}/f_1100900.png`, accent: '#ec4899', game: 'fate-grand-order', display: 'Space Ishtar' },
  'arjuna (alter)': { url: `${FGO_CDN}/f_7033000.png`, accent: '#818cf8', game: 'fate-grand-order', display: 'Arjuna (Alter)' },
  'kama': { url: `${FGO_CDN}/f_6037000.png`, accent: '#f43f5e', game: 'fate-grand-order', display: 'Kama' },
  'mordred': { url: `${FGO_CDN}/f_1009000.png`, accent: '#ef4444', game: 'fate-grand-order', display: 'Mordred' },
  'ozymandias': { url: `${FGO_CDN}/f_4012000.png`, accent: '#f59e0b', game: 'fate-grand-order', display: 'Ozymandias' },
  'altria pendragon': { url: `${FGO_CDN}/f_1001000.png`, accent: '#3b82f6', game: 'fate-grand-order', display: 'Altria Pendragon' },
  'ishtar': { url: `${FGO_CDN}/f_2020000.png`, accent: '#facc15', game: 'fate-grand-order', display: 'Ishtar' },
  'karna': { url: `${FGO_CDN}/f_3004000.png`, accent: '#f97316', game: 'fate-grand-order', display: 'Karna' },
  'zhuge liang (waver)': { url: `${FGO_CDN}/f_5019000.png`, accent: '#10b981', game: 'fate-grand-order', display: 'Zhuge Liang (Waver)' },
  'tamamo no mae': { url: `${FGO_CDN}/f_5007000.png`, accent: '#f472b6', game: 'fate-grand-order', display: 'Tamamo no Mae' },
  'edmond dantès': { url: `${FGO_CDN}/f_1100200.png`, accent: '#14b8a6', game: 'fate-grand-order', display: 'Edmond Dantès' }
};

const WEAPON_IMAGES: Record<string, StaticVisualEntry> = {
  // ── Genshin Impact 5★ Weapons (Enka Network) ──
  'ánh sáng đêm sương mù': { url: `${ENKA_GI}/UI_EquipIcon_Sword_Narukami.png`, accent: '#a855f7', game: 'genshin-impact', display: 'Ánh Sáng Đêm Sương Mù' },
  'trượng hộ ma': { url: `${ENKA_GI}/UI_EquipIcon_Pole_Homa.png`, accent: '#ef4444', game: 'genshin-impact', display: 'Trượng Hộ Ma' },
  'đoạn thảo trường đao': { url: `${ENKA_GI}/UI_EquipIcon_Pole_Narukami.png`, accent: '#9333ea', game: 'genshin-impact', display: 'Đoạn Thảo Trường Đao' },
  'nhược thủy': { url: `${ENKA_GI}/UI_EquipIcon_Bow_Kirin.png`, accent: '#3b82f6', game: 'genshin-impact', display: 'Nhược Thủy' },
  'nghi thức dòng chảy vĩnh hằng': { url: `${ENKA_GI}/UI_EquipIcon_Catalyst_Iudex.png`, accent: '#38bdf8', game: 'genshin-impact', display: 'Nghi Thức Dòng Chảy Vĩnh Hằng' },
  'lời thề tự do cổ xưa': { url: `${ENKA_GI}/UI_EquipIcon_Sword_Widsith.png`, accent: '#2dd4bf', game: 'genshin-impact', display: 'Lời Thề Tự Do Cổ Xưa' },
  'hình thái xích nguyệt': { url: `${ENKA_GI}/UI_EquipIcon_Pole_BloodMoon.png`, accent: '#dc2626', game: 'genshin-impact', display: 'Hình Thái Xích Nguyệt' },
  'bàn nham kết lục': { url: `${ENKA_GI}/UI_EquipIcon_Sword_Morax.png`, accent: '#10b981', game: 'genshin-impact', display: 'Bàn Nham Kết Lục' },
  'hòa phác diên': { url: `${ENKA_GI}/UI_EquipIcon_Pole_Morax.png`, accent: '#14b8a6', game: 'genshin-impact', display: 'Hòa Phác Diên' },
  'dư âm tiếng hạc': { url: `${ENKA_GI}/UI_EquipIcon_Catalyst_MountainGale.png`, accent: '#34d399', game: 'genshin-impact', display: 'Dư Âm Tiếng Hạc' },
  'phán quyết': { url: `${ENKA_GI}/UI_EquipIcon_Claymore_GoldenVerdict.png`, accent: '#eab308', game: 'genshin-impact', display: 'Phán Quyết' },
  'ánh lá phán quyết': { url: `${ENKA_GI}/UI_EquipIcon_Sword_Ayus.png`, accent: '#22c55e', game: 'genshin-impact', display: 'Ánh Lá Phán Quyết' },
  'cõi mộng ngàn đêm': { url: `${ENKA_GI}/UI_EquipIcon_Catalyst_Ayus.png`, accent: '#4ade80', game: 'genshin-impact', display: 'Cõi Mộng Ngàn Đêm' },
  'hủy diệt': { url: `${ENKA_GI}/UI_EquipIcon_Pole_Santika.png`, accent: '#67e8f9', game: 'genshin-impact', display: 'Hủy Diệt' },

  // ── Wuthering Waves 5★ Signature Weapons (Verified Direct CDN Icons) ──
  'ages of harvest': { url: 'https://wuwatracker.com/api/weapon-icons/file/ages-of-harvest.webp', accent: '#facc15', game: 'wuthering-waves', display: 'Ages of Harvest' },
  'blazing brilliance': { url: `${WW_CDN}/1/17/Weapon_Blazing_Brilliance.png`, accent: '#ef4444', game: 'wuthering-waves', display: 'Blazing Brilliance' },
  'stringmaster': { url: `${WW_CDN}/1/16/Weapon_Stringmaster.png`, accent: '#a855f7', game: 'wuthering-waves', display: 'Stringmaster' },
  'verdant summit': { url: `${WW_CDN}/e/e9/Weapon_Verdant_Summit.png`, accent: '#10b981', game: 'wuthering-waves', display: 'Verdant Summit' },
  'emerald of genesis': { url: `${WW_CDN}/d/d8/Weapon_Emerald_of_Genesis.png`, accent: '#2dd4bf', game: 'wuthering-waves', display: 'Emerald of Genesis' },
  'red spring': { url: `${WW_CDN}/7/7e/Weapon_Red_Spring.png`, accent: '#f43f5e', game: 'wuthering-waves', display: 'Red Spring' },
  'stellar symphony': { url: `${WW_CDN}/5/5e/Weapon_Stellar_Symphony.png`, accent: '#38bdf8', game: 'wuthering-waves', display: 'Stellar Symphony' },
  'rime-draped sprouts': { url: `${WW_CDN}/f/f8/Absolute_Pulsation_Rime-Draped_Sprouts.png`, accent: '#60a5fa', game: 'wuthering-waves', display: 'Rime-Draped Sprouts' },
  'verity handle': { url: `${WW_CDN}/1/11/Weapon_Verity%27s_Handle.png`, accent: '#8b5cf6', game: 'wuthering-waves', display: "Verity's Handle" },
  "verity's handle": { url: `${WW_CDN}/1/11/Weapon_Verity%27s_Handle.png`, accent: '#8b5cf6', game: 'wuthering-waves', display: "Verity's Handle" },
  'the last dance': { url: `${WW_CDN}/e/e0/Weapon_The_Last_Dance.png`, accent: '#fb7185', game: 'wuthering-waves', display: 'The Last Dance' },

  // ── HSR 5★ Light Cones (StarRailRes) ──
  'dọc theo bờ biển đã qua': { url: `${HSR_CDN}/light_cone/23024.png`, accent: '#a855f7', game: 'honkai-star-rail', display: 'Dọc Theo Bờ Biển Đã Qua' },
  'vô số mùa xuân ấy': { url: `${HSR_CDN}/light_cone/23029.png`, accent: '#f97316', game: 'honkai-star-rail', display: 'Vô Số Mùa Xuân Ấy' },
  'giấc mộng nên dừng ở đâu': { url: `${HSR_CDN}/light_cone/23025.png`, accent: '#34d399', game: 'honkai-star-rail', display: 'Giấc Mộng Nên Dừng Ở Đâu' },
  'tôi trong gương ngày ấy': { url: `${HSR_CDN}/light_cone/23019.png`, accent: '#38bdf8', game: 'honkai-star-rail', display: 'Tôi Trong Gương Ngày Ấy' },
  'ta sẽ đi săn': { url: `${HSR_CDN}/light_cone/23031.png`, accent: '#2dd4bf', game: 'honkai-star-rail', display: 'Ta Sẽ Đi Săn' },
  'sắc đêm rực sáng': { url: `${HSR_CDN}/light_cone/23026.png`, accent: '#c084fc', game: 'honkai-star-rail', display: 'Sắc Đêm Rực Sáng' },
  'vận mệnh không công bằng': { url: `${HSR_CDN}/light_cone/23023.png`, accent: '#eab308', game: 'honkai-star-rail', display: 'Vận Mệnh Không Công Bằng' },
  'chỉ cần chờ đợi': { url: `${HSR_CDN}/light_cone/23006.png`, accent: '#9333ea', game: 'honkai-star-rail', display: 'Chỉ Cần Chờ Đợi' },
  'tái tạo ký ức': { url: `${HSR_CDN}/light_cone/23022.png`, accent: '#8b5cf6', game: 'honkai-star-rail', display: 'Tái Tạo Ký Ức' },
  'chuyến bay trở về mặt đất': { url: `${HSR_CDN}/light_cone/23034.png`, accent: '#facc15', game: 'honkai-star-rail', display: 'Chuyến Bay Trở Về Mặt Đất' },
  'trước bình minh': { url: `${HSR_CDN}/light_cone/23010.png`, accent: '#f59e0b', game: 'honkai-star-rail', display: 'Trước Bình Minh' },

  // ── Punishing: Gray Raven 6★ Signature Weapons (Matched to Construct Icons) ──
  'nightblaze': { url: `${PGR_CDN}/f/f3/Dialogue-CrimsonWeave-Icon.png`, accent: '#38bdf8', game: 'punishing-gray-raven', display: 'Nightblaze' },
  'hecate': { url: `${PGR_CDN}/9/97/Dialogue-Stigmata-Icon.png`, accent: '#facc15', game: 'punishing-gray-raven', display: 'Hecate' },
  'metis': { url: `${PGR_CDN}/thumb/2/2b/Character-LostLullaby-Portrait.png/200px-Character-LostLullaby-Portrait.png`, accent: '#a855f7', game: 'punishing-gray-raven', display: 'Metis' },
  'kaleido': { url: `${PGR_CDN}/9/93/Dialogue-Shukra-Icon.png`, accent: '#67e8f9', game: 'punishing-gray-raven', display: 'Kaleido' },
  'nightblade': { url: `${PGR_CDN}/4/4e/Dialogue-Epitaph-Icon.png`, accent: '#f97316', game: 'punishing-gray-raven', display: 'Nightblade' },

  // ── Honkai Impact 3rd PRI-ARM Signature Weapons (Verified Static Wikia Fastly CDN) ──
  'domain of genesis': { url: `${HI3_CDN}/e/ed/Domain_of_Genesis_%285%29.png`, accent: '#a855f7', game: 'honkai-impact-3rd', display: 'Domain of Genesis' },
  'domain of unity': { url: `${HI3_CDN}/7/7a/Domain_of_Unity_%285%29.png`, accent: '#c084fc', game: 'honkai-impact-3rd', display: 'Domain of Unity' },
  'domain of ascension': { url: `${HI3_CDN}/3/3b/Domain_of_Ascension_-_Truth_Continuity_%285%29.png`, accent: '#38bdf8', game: 'honkai-impact-3rd', display: 'Domain of Ascension' },
  'banquet rose': { url: `${HI3_CDN}/e/ee/Banquet_Rose_%284%29.png`, accent: '#e11d48', game: 'honkai-impact-3rd', display: 'Banquet Rose' },
  'purge of ten faces': { url: `${HI3_CDN}/a/a6/Purge_of_Ten_Faces_%284%29.png`, accent: '#facc15', game: 'honkai-impact-3rd', display: 'Purge of Ten Faces' },

  // ── Zenless Zone Zero Rank S W-Engines (Verified Direct Static Wikia Fastly CDN) ──
  'deep sea visitor': { url: `${ZZZ_CDN}/3/32/W-Engine_Deep_Sea_Visitor.png`, accent: '#38bdf8', game: 'zenless-zone-zero', display: 'Deep Sea Visitor' },
  'the restrained': { url: `${ZZZ_CDN}/a/a8/W-Engine_The_Restrained.png`, accent: '#60a5fa', game: 'zenless-zone-zero', display: 'The Restrained' },
  'sharpened stinger': { url: `${ZZZ_CDN}/0/0c/W-Engine_Sharpened_Stinger.png`, accent: '#f43f5e', game: 'zenless-zone-zero', display: 'Sharpened Stinger' },
  'flamemaker shaker': { url: `${ZZZ_CDN}/d/dd/W-Engine_Flamemaker_Shaker.png`, accent: '#f97316', game: 'zenless-zone-zero', display: 'Flamemaker Shaker' },
  'hailstorm shrine': { url: `${ZZZ_CDN}/f/fb/W-Engine_Hailstorm_Shrine.png`, accent: '#06b6d4', game: 'zenless-zone-zero', display: 'Hailstorm Shrine' },
  'timeweaver': { url: `${ZZZ_CDN}/d/dc/W-Engine_Timeweaver.png`, accent: '#8b5cf6', game: 'zenless-zone-zero', display: 'Timeweaver' },
  'tusks of fury': { url: `${ZZZ_CDN}/f/ff/W-Engine_Tusks_of_Fury.png`, accent: '#f59e0b', game: 'zenless-zone-zero', display: 'Tusks of Fury' },
  'riot suppressor mark vi': { url: `${ZZZ_CDN}/4/44/W-Engine_Riot_Suppressor_Mark_VI.png`, accent: '#ec4899', game: 'zenless-zone-zero', display: 'Riot Suppressor Mark VI' },
  'ice-jade teapot': { url: `${ZZZ_CDN}/5/53/W-Engine_Ice-Jade_Teapot.png`, accent: '#2dd4bf', game: 'zenless-zone-zero', display: 'Ice-Jade Teapot' },

  // ── Arknights: Endfield 6★ Weapons (Verified Direct Static Wikia Fastly CDN) ──
  'forgeborn scathe': { url: `${EF_CDN}/0/0c/Weapon_Forgeborn_Scathe.png`, accent: '#f97316', game: 'arknights-endfield', display: 'Forgeborn Scathe' },
  'thermite cutter': { url: `${EF_CDN}/0/0e/Weapon_Thermite_Cutter.png`, accent: '#ef4444', game: 'arknights-endfield', display: 'Thermite Cutter' },
  'grand vision': { url: `${EF_CDN}/5/59/Weapon_Grand_Vision.png`, accent: '#38bdf8', game: 'arknights-endfield', display: 'Grand Vision' },
  'artzy tyrannical': { url: `${EF_CDN}/d/dc/%D0%9E%D1%80%D1%83%D0%B6%D0%B8%D0%B5_%D0%90%D1%80%D1%82%D0%B8%D1%81%D1%82_%D0%A2%D0%B8%D1%80%D0%B0%D0%BD%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9_%D0%98%D0%BA%D0%BE%D0%BD%D0%BA%D0%B0.png`, accent: '#ec4899', game: 'arknights-endfield', display: 'Artzy Tyrannical' },
  'delivery guaranteed': { url: `${EF_CDN}/c/c0/%D0%9E%D1%80%D1%83%D0%B6%D0%B8%D0%B5_%D0%9C%D0%BE%D0%B4%D1%83%D0%BB%D1%8C_%D0%B2%D0%B7%D1%80%D1%8B%D0%B2%D0%B0_%D0%98%D0%BA%D0%BE%D0%BD%D0%BA%D0%B0.png`, accent: '#facc15', game: 'arknights-endfield', display: 'Delivery Guaranteed' },

  // ── VALORANT Official Base Fallback (also live-enriched by valorant-api.com!) ──
  'prime vandal': { url: 'https://media.valorant-api.com/weaponskins/2f5917d4-4bad-8b6b-c7bd-dedb8118029d/displayicon.png', accent: '#facc15', game: 'valorant', display: 'Prime Vandal' }
};

const PALETTES: [string, string, string][] = [
  ['#1e1b4b', '#6d28d9', '#c4b5fd'],
  ['#0c4a6e', '#0284c7', '#7dd3fc'],
  ['#500724', '#db2777', '#f9a8d4'],
  ['#064e3b', '#059669', '#6ee7b7'],
  ['#78350f', '#d97706', '#fde68a'],
  ['#7f1d1d', '#dc2626', '#fca5a5'],
  ['#1e3a8a', '#2563eb', '#93c5fd']
];

// ============================================================================
// PRIORITY #0: ADMIN CUSTOM UPLOADED ASSETS (from /api/visual-assets DB)
// ============================================================================
const customByGameAndKey = new Map<string, CustomVisualAsset>();
const customByKindAndKey = new Map<string, CustomVisualAsset>();
const resolvedLiveMaps = new Map<string, Record<string, string>>();
const resolvedLiveLists = new Map<string, { name: string; url: string }[]>();

export function normalizeVisualKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+(c\d+|e\d+|s\d+|m\d+|np\d+|ue\d+|ss|sss)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function registerCustomVisualAssets(assets: CustomVisualAsset[]): void {
  for (const a of assets || []) {
    if (!a || !a.imageUrl || !a.itemName) continue;
    const slug = (a.gameSlug || '').trim().toLowerCase();
    const kind = a.assetKind === 'WEAPON' ? 'weapon' : 'character';
    const key = normalizeVisualKey(a.normalizedKey || a.itemName);
    if (!key) continue;
    if (slug) {
      customByGameAndKey.set(`${slug}|${kind}|${key}`, a);
    }
    customByKindAndKey.set(`${kind}|${key}`, a);
  }
}

export function getCustomAssetsForGame(gameSlug: string | undefined, kind: 'character' | 'weapon'): CustomVisualAsset[] {
  if (!gameSlug) return [];
  const slug = gameSlug.trim().toLowerCase();
  const prefix = `${slug}|${kind}|`;
  const out: CustomVisualAsset[] = [];
  for (const [k, v] of customByGameAndKey.entries()) {
    if (k.startsWith(prefix)) {
      out.push(v);
    }
  }
  return out;
}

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

export function buildGachaPortraitFallback(name: string, kind: 'character' | 'weapon'): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
  }
  const [c1, c2, glow] = PALETTES[Math.abs(hash) % PALETTES.length];

  const artwork = kind === 'weapon'
    ? `
      <circle cx="32" cy="27" r="18" fill="${glow}" opacity="0.16"/>
      <path d="M47 11 L52 16 L26 42 L19 44 L21 37 Z" fill="#ffffff" opacity="0.92"/>
      <path d="M47 11 L52 16 L37 31 L32 26 Z" fill="${glow}"/>
      <path d="M18 33 L29 44" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="17" cy="46" r="2.6" fill="#fde047"/>
      <circle cx="48" cy="36" r="1.8" fill="#ffffff" opacity="0.8"/>
      <circle cx="17" cy="18" r="1.5" fill="#fde047" opacity="0.85"/>
    `
    : `
      <circle cx="32" cy="24" r="18" fill="${glow}" opacity="0.18"/>
      <path d="M16 18 L24 23 L32 12 L40 23 L48 18 L44 33 L20 33 Z" fill="${glow}" opacity="0.92"/>
      <circle cx="32" cy="25" r="7" fill="#ffffff" opacity="0.94"/>
      <path d="M18 47 C20 37, 44 37, 46 47" fill="#ffffff" opacity="0.82"/>
      <circle cx="14" cy="14" r="1.6" fill="#fde047"/>
      <circle cx="50" cy="14" r="1.6" fill="#fde047"/>
    `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="8" fill="url(#g)"/>
    ${artwork}
    <rect x="0" y="52" width="64" height="12" fill="rgba(9,13,24,0.68)"/>
    <text x="32" y="61" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="800" fill="#fde047">★★★★★</text>
  </svg>`;

  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function findMatchedVisual(
  rawLower: string,
  normKey: string,
  map: Record<string, StaticVisualEntry>
): StaticVisualEntry | undefined {
  if (map[rawLower]) return map[rawLower];
  if (map[normKey]) return map[normKey];
  for (const [entryKey, info] of Object.entries(map)) {
    if (entryKey.length >= 4 && (normKey.includes(entryKey) || entryKey.includes(normKey))) {
      return info;
    }
  }
  return undefined;
}

function findCustomVisual(
  normKey: string,
  kind: 'character' | 'weapon',
  gameSlug?: string
): CustomVisualAsset | undefined {
  if (gameSlug) {
    const slug = gameSlug.trim().toLowerCase();
    const exact = customByGameAndKey.get(`${slug}|${kind}|${normKey}`);
    if (exact) return exact;
  }
  return customByKindAndKey.get(`${kind}|${normKey}`);
}

function findCachedLiveUrl(
  rawLower: string,
  normKey: string,
  kind: 'character' | 'weapon',
  gameSlug?: string
): string | undefined {
  if (!gameSlug) return undefined;
  const cacheKey = getLiveCacheKey(gameSlug, kind);
  if (!cacheKey) return undefined;
  const map = resolvedLiveMaps.get(cacheKey);
  if (!map) return undefined;
  const cleanedKey = normKey.replace(/^dao\s+/i, '').trim();
  if (map[rawLower]) return map[rawLower];
  if (map[normKey]) return map[normKey];
  if (map[cleanedKey]) return map[cleanedKey];
  for (const [k, v] of Object.entries(map)) {
    if (k.length >= 4 && (cleanedKey.includes(k) || k.includes(cleanedKey))) {
      return v;
    }
  }
  return undefined;
}

function getLiveCacheKey(gameSlug: string, kind: 'character' | 'weapon'): string | null {
  switch (gameSlug) {
    case 'genshin-impact': return kind === 'character' ? 'gi-chars' : 'gi-weapons';
    case 'honkai-star-rail': return kind === 'character' ? 'hsr-chars' : 'hsr-weapons';
    case 'fate-grand-order': return kind === 'character' ? 'fgo-chars' : null;
    case 'blue-archive': return kind === 'character' ? 'ba-students' : null;
    case 'azur-lane': return kind === 'character' ? 'al-ships' : 'al-equips';
    case 'arknights': return kind === 'character' ? 'ak-ops' : null;
    case 'valorant': return kind === 'weapon' ? 'valorant-skins' : null;
    case 'league-of-legends': return kind === 'character' ? 'lol-champs' : null;
    case 'wuthering-waves': return kind === 'character' ? 'ww-chars' : 'ww-weapons';
    case 'zenless-zone-zero': return kind === 'character' ? 'zzz-chars' : 'zzz-weapons';
    case 'honkai-impact-3rd': return kind === 'character' ? 'hi3-chars' : 'hi3-weapons';
    case 'punishing-gray-raven': return kind === 'character' ? 'pgr-chars' : 'pgr-weapons';
    case 'arknights-endfield':
    case 'endfield':
      return kind === 'character' ? 'ef-chars' : 'ef-weapons';
    default: return null;
  }
}

export function resolveFacetVisual(
  name: string,
  kind: 'character' | 'weapon',
  gameSlug?: string
): FacetVisualInfo {
  const rawLower = name.trim().toLowerCase();
  const normKey = normalizeVisualKey(name);
  const fallbackUrl = buildGachaPortraitFallback(name, kind);

  // 1. Highest priority: Custom Admin-uploaded image in DB
  const customHit = findCustomVisual(normKey, kind, gameSlug);
  if (customHit) {
    return {
      name,
      imageUrl: customHit.imageUrl,
      fallbackUrl,
      accent: '#38bdf8',
      isStaticHit: true,
      source: 'custom'
    };
  }

  // 2. Verified Static CDN map
  const map = kind === 'character' ? CHARACTER_IMAGES : WEAPON_IMAGES;
  const hit = findMatchedVisual(rawLower, normKey, map);
  if (hit) {
    return {
      name,
      imageUrl: hit.url,
      fallbackUrl,
      accent: hit.accent,
      isStaticHit: true,
      source: 'static'
    };
  }

  // 3. Previously fetched Live API cache (instant synchronous hit!)
  const liveHit = findCachedLiveUrl(rawLower, normKey, kind, gameSlug);
  if (liveHit) {
    return {
      name,
      imageUrl: liveHit,
      fallbackUrl,
      accent: '#38bdf8',
      isStaticHit: true,
      source: 'live'
    };
  }

  return {
    name,
    imageUrl: fallbackUrl,
    fallbackUrl,
    accent: '#38bdf8',
    isStaticHit: false,
    source: 'fallback'
  };
}

// ============================================================================
// LIVE OFFICIAL PUBLIC API ENRICHER (Cached in memory per game)
// Automatically resolves real official artwork for Genshin, HSR (EN+VI), FGO,
// Blue Archive, VALORANT, ZZZ, Endfield, and Azur Lane!
// ============================================================================
const liveApiCache = new Map<string, Promise<Record<string, string>>>();

export async function enrichGameFacetVisuals(
  gameSlug: string | undefined,
  characters: FacetVisualInfo[],
  weapons: FacetVisualInfo[]
): Promise<void> {
  if (!gameSlug) return;

  try {
    const charKey = getLiveCacheKey(gameSlug, 'character');
    const weapKey = getLiveCacheKey(gameSlug, 'weapon');
    const [charMap, weapMap] = await Promise.all([
      charKey ? loadLiveKeyByName(charKey) : Promise.resolve({}),
      weapKey ? loadLiveKeyByName(weapKey) : Promise.resolve({})
    ]);
    applyMapToVisuals(characters, charMap);
    applyMapToVisuals(weapons, weapMap);
  } catch {
    // Silent fallback: static CDN & SVG crests remain visible
  }
}

/**
 * Loads visual catalog suggestions for the Admin Product Modal (Custom DB + Static CDN + Live API)
 * so Admin can pick characters/weapons visually with zero typos!
 */
export async function loadCatalogSuggestionsForGame(
  gameSlug: string | undefined,
  kind: 'character' | 'weapon'
): Promise<FacetVisualInfo[]> {
  if (!gameSlug) return [];
  const slug = gameSlug.trim().toLowerCase();
  const meta = getGameFilterMeta(slug);
  if (kind === 'weapon' && meta.hideWeapons) return [];
  if (kind === 'character' && meta.hideCharacters) return [];

  // Trigger Live API load if supported for this game
  const liveKey = getLiveCacheKey(slug, kind);
  if (liveKey) {
    try {
      await loadLiveKeyByName(liveKey);
    } catch {
      // Ignore network errors, static + custom remain available
    }
  }

  const seen = new Set<string>();
  const out: FacetVisualInfo[] = [];

  // 1. Admin custom uploaded assets first
  for (const c of getCustomAssetsForGame(slug, kind)) {
    const k = normalizeVisualKey(c.itemName);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push({
      name: c.itemName,
      imageUrl: c.imageUrl,
      fallbackUrl: buildGachaPortraitFallback(c.itemName, kind),
      accent: '#38bdf8',
      isStaticHit: true,
      source: 'custom'
    });
  }

  // 2. Built-in verified static entries for this game
  const canonicalSlug = slug === 'endfield' ? 'arknights-endfield' : slug;
  const staticMap = kind === 'character' ? CHARACTER_IMAGES : WEAPON_IMAGES;
  for (const entry of Object.values(staticMap)) {
    if (entry.game !== canonicalSlug) continue;
    const k = normalizeVisualKey(entry.display);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push({
      name: entry.display,
      imageUrl: entry.url,
      fallbackUrl: buildGachaPortraitFallback(entry.display, kind),
      accent: entry.accent,
      isStaticHit: true,
      source: 'static'
    });
  }

  // 3. Expanded Live API catalog (all remaining characters/weapons of this game)
  if (liveKey) {
    const liveList = resolvedLiveLists.get(liveKey) || [];
    for (const item of liveList) {
      const k = normalizeVisualKey(item.name);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push({
        name: item.name,
        imageUrl: item.url,
        fallbackUrl: buildGachaPortraitFallback(item.name, kind),
        accent: '#60a5fa',
        isStaticHit: true,
        source: 'live'
      });
    }
  }

  return out;
}

async function loadLiveKeyByName(liveKey: string): Promise<Record<string, string>> {
  switch (liveKey) {
    case 'gi-chars': return fetchCachedMap(liveKey, loadGenshinCharMap);
    case 'gi-weapons': return fetchCachedMap(liveKey, loadGenshinWeaponMap);
    case 'hsr-chars': return fetchCachedMap(liveKey, loadHsrCharMap);
    case 'hsr-weapons': return fetchCachedMap(liveKey, loadHsrWeaponMap);
    case 'fgo-chars': return fetchCachedMap(liveKey, loadFgoServantMap);
    case 'ba-students': return fetchCachedMap(liveKey, loadBlueArchiveMap);
    case 'al-ships': return fetchCachedMap(liveKey, loadAzurLaneShipsMap);
    case 'al-equips': return fetchCachedMap(liveKey, loadAzurLaneEquipsMap);
    case 'ak-ops': return fetchCachedMap(liveKey, loadArknightsOperatorsMap);
    case 'valorant-skins': return fetchCachedMap(liveKey, loadValorantSkinMap);
    case 'lol-champs': return fetchCachedMap(liveKey, loadLolChampionsMap);
    case 'ww-chars': return fetchCachedMap(liveKey, () => loadBackendRosterMap('wuthering-waves', 'CHARACTER', 'ww-chars'));
    case 'ww-weapons': return fetchCachedMap(liveKey, () => loadBackendRosterMap('wuthering-waves', 'WEAPON', 'ww-weapons'));
    case 'zzz-chars': return fetchCachedMap(liveKey, loadZzzCharMap);
    case 'zzz-weapons': return fetchCachedMap(liveKey, loadZzzWeaponMap);
    case 'hi3-chars': return fetchCachedMap(liveKey, () => loadBackendRosterMap('honkai-impact-3rd', 'CHARACTER', 'hi3-chars'));
    case 'hi3-weapons': return fetchCachedMap(liveKey, () => loadBackendRosterMap('honkai-impact-3rd', 'WEAPON', 'hi3-weapons'));
    case 'pgr-chars': return fetchCachedMap(liveKey, () => loadBackendRosterMap('punishing-gray-raven', 'CHARACTER', 'pgr-chars'));
    case 'pgr-weapons': return fetchCachedMap(liveKey, () => loadBackendRosterMap('punishing-gray-raven', 'WEAPON', 'pgr-weapons'));
    case 'ef-chars': return fetchCachedMap(liveKey, () => loadBackendRosterMap('arknights-endfield', 'CHARACTER', 'ef-chars'));
    case 'ef-weapons': return fetchCachedMap(liveKey, () => loadBackendRosterMap('arknights-endfield', 'WEAPON', 'ef-weapons'));
    default: return {};
  }
}

function fetchCachedMap(key: string, loader: () => Promise<Record<string, string>>): Promise<Record<string, string>> {
  if (!liveApiCache.has(key)) {
    liveApiCache.set(
      key,
      loader()
        .then(map => {
          resolvedLiveMaps.set(key, map);
          return map;
        })
        .catch(() => ({}))
    );
  }
  return liveApiCache.get(key)!;
}

function applyMapToVisuals(list: FacetVisualInfo[], map: Record<string, string>, overrideStatic = false): void {
  if (!map || Object.keys(map).length === 0) return;
  for (const item of list) {
    if (item.source === 'custom') continue; // Never overwrite Admin custom uploaded images!
    if (item.isStaticHit && !overrideStatic) continue;
    const rawKey = item.name.trim().toLowerCase();
    const normKey = normalizeVisualKey(item.name);
    const cleanedKey = normKey.replace(/^dao\s+/i, '').trim();

    let url = map[rawKey] || map[normKey] || map[cleanedKey];
    if (!url) {
      for (const [k, v] of Object.entries(map)) {
        if (k.length >= 4 && (cleanedKey.includes(k) || k.includes(cleanedKey))) {
          url = v;
          break;
        }
      }
    }
    if (url) {
      item.imageUrl = url;
      item.isStaticHit = true;
      item.source = 'live';
    }
  }
}

async function loadGenshinCharMap(): Promise<Record<string, string>> {
  const res = await fetch('https://genshin.jmp.blue/characters/all');
  if (!res.ok) return {};
  const list = await res.json();
  const out: Record<string, string> = {};
  const items: { name: string; url: string; rarity: number }[] = [];
  for (const ch of Array.isArray(list) ? list : []) {
    const id = String(ch?.id || '').trim().toLowerCase();
    const name = String(ch?.name || '').trim();
    if (!id || !name) continue;
    const url = `https://genshin.jmp.blue/characters/${id}/icon-big`;
    out[name.toLowerCase()] = url;
    out[id.replace(/-/g, ' ')] = url;
    items.push({ name, url, rarity: Number(ch?.rarity || 0) });
  }
  items.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  resolvedLiveLists.set('gi-chars', items.map(({ name, url }) => ({ name, url })));
  return out;
}

async function loadGenshinWeaponMap(): Promise<Record<string, string>> {
  const res = await fetch('https://genshin.jmp.blue/weapons/all');
  if (!res.ok) return {};
  const list = await res.json();
  const out: Record<string, string> = {};
  const items: { name: string; url: string; rarity: number }[] = [];
  for (const wp of Array.isArray(list) ? list : []) {
    const id = String(wp?.id || '').trim().toLowerCase();
    const name = String(wp?.name || '').trim();
    if (!id || !name) continue;
    const url = `https://genshin.jmp.blue/weapons/${id}/icon`;
    out[name.toLowerCase()] = url;
    const rarity = Number(wp?.rarity || 0);
    if (rarity >= 4) {
      items.push({ name, url, rarity });
    }
  }
  items.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  resolvedLiveLists.set('gi-weapons', items.map(({ name, url }) => ({ name, url })));
  return out;
}

async function loadHsrCharMap(): Promise<Record<string, string>> {
  const [enRes, viRes] = await Promise.all([
    fetch(`${HSR_RAW}/index_new/en/characters.json`).catch(() => null),
    fetch(`${HSR_RAW}/index_new/vi/characters.json`).catch(() => null)
  ]);
  const out: Record<string, string> = {};
  const items: { name: string; url: string; rarity: number }[] = [];
  const seenSug = new Set<string>();

  for (const res of [enRes, viRes]) {
    if (!res || !res.ok) continue;
    const data = await res.json();
    for (const ch of Object.values<any>(data || {})) {
      const name = String(ch?.name || '').trim();
      const icon = String(ch?.icon || '').trim();
      if (!name || !icon || name.includes('{NICKNAME}')) continue;
      const url = `${HSR_RAW}/${icon}`;
      out[name.toLowerCase()] = url;
      if (!seenSug.has(icon)) {
        seenSug.add(icon);
        items.push({ name, url, rarity: Number(ch?.rarity || 0) });
      }
    }
  }
  items.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  resolvedLiveLists.set('hsr-chars', items.map(({ name, url }) => ({ name, url })));
  return out;
}

async function loadHsrWeaponMap(): Promise<Record<string, string>> {
  const [viRes, enRes] = await Promise.all([
    fetch(`${HSR_RAW}/index_new/vi/light_cones.json`).catch(() => null),
    fetch(`${HSR_RAW}/index_new/en/light_cones.json`).catch(() => null)
  ]);
  const out: Record<string, string> = {};
  const items: { name: string; url: string; rarity: number }[] = [];
  const seenSug = new Set<string>();

  for (const res of [viRes, enRes]) {
    if (!res || !res.ok) continue;
    const data = await res.json();
    for (const lc of Object.values<any>(data || {})) {
      const name = String(lc?.name || '').trim();
      const icon = String(lc?.icon || '').trim();
      if (!name || !icon) continue;
      const url = `${HSR_RAW}/${icon}`;
      out[name.toLowerCase()] = url;
      const rarity = Number(lc?.rarity || 0);
      if (rarity >= 4 && !seenSug.has(icon)) {
        seenSug.add(icon);
        items.push({ name, url, rarity });
      }
    }
  }
  items.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  resolvedLiveLists.set('hsr-weapons', items.map(({ name, url }) => ({ name, url })));
  return out;
}

async function loadFgoServantMap(): Promise<Record<string, string>> {
  const res = await fetch('https://api.atlasacademy.io/export/NA/basic_servant.json');
  if (!res.ok) return {};
  const list = await res.json();
  const out: Record<string, string> = {};
  const items: { name: string; url: string; rarity: number }[] = [];
  for (const svt of Array.isArray(list) ? list : []) {
    const name = String(svt?.name || '').trim();
    const face = String(svt?.face || '').trim();
    if (!name || !face) continue;
    out[name.toLowerCase()] = face;
    items.push({ name, url: face, rarity: Number(svt?.rarity || 0) });
  }
  items.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  resolvedLiveLists.set('fgo-chars', items.map(({ name, url }) => ({ name, url })));
  return out;
}

async function loadAzurLaneShipsMap(): Promise<Record<string, string>> {
  const res = await fetch('https://raw.githubusercontent.com/AzurAPI/azurapi-js-setup/master/ships.json');
  if (!res.ok) return {};
  const list = await res.json();
  const out: Record<string, string> = {};
  const rarityRank: Record<string, number> = {
    'ultra rare': 6,
    'decisive': 6,
    'priority': 5,
    'super rare': 5,
    'elite': 4,
    'rare': 3,
    'normal': 2
  };
  const items: { name: string; url: string; rank: number }[] = [];
  for (const ship of Array.isArray(list) ? list : []) {
    const name = String(ship?.names?.en || ship?.names?.code || '').trim();
    const thumb = String(ship?.thumbnail || '').trim();
    if (!name || !thumb) continue;
    out[name.toLowerCase()] = thumb;
    const rank = rarityRank[String(ship?.rarity || '').toLowerCase()] || 1;
    items.push({ name, url: thumb, rank });
  }
  items.sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name));
  resolvedLiveLists.set('al-ships', items.map(({ name, url }) => ({ name, url })));
  return out;
}

async function loadAzurLaneEquipsMap(): Promise<Record<string, string>> {
  const res = await fetch('https://raw.githubusercontent.com/AzurAPI/azurapi-js-setup/master/equipments.json');
  if (!res.ok) return {};
  const list = await res.json();
  const out: Record<string, string> = {};
  const suggestions: { name: string; url: string }[] = [];
  for (const eq of Array.isArray(list) ? list : []) {
    const name = String(eq?.names?.en || '').trim();
    const img = String(eq?.image || '').trim();
    if (!name || !img) continue;
    out[name.toLowerCase()] = img;
    suggestions.push({ name, url: img });
  }
  resolvedLiveLists.set('al-equips', suggestions);
  return out;
}

async function loadArknightsOperatorsMap(): Promise<Record<string, string>> {
  const res = await fetch('https://raw.githubusercontent.com/Kengxxiao/ArknightsGameData_YoStar/main/en_US/gamedata/excel/character_table.json');
  if (!res.ok) return {};
  const data = await res.json();
  const out: Record<string, string> = {};
  const items: { name: string; url: string; rarity: number }[] = [];
  for (const [charId, op] of Object.entries<any>(data || {})) {
    if (!charId.startsWith('char_')) continue;
    const prof = String(op?.profession || '');
    if (op?.isNotObtainable === true || prof === 'TOKEN' || prof === 'TRAP') continue;
    const name = String(op?.name || '').trim();
    if (!name) continue;
    const url = `${AK_CDN}/${charId}.png`;
    out[name.toLowerCase()] = url;
    const rawRarity = String(op?.rarity || '');
    const rarity = rawRarity.includes('6') ? 6 : rawRarity.includes('5') ? 5 : rawRarity.includes('4') ? 4 : 3;
    items.push({ name, url, rarity });
  }
  items.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  resolvedLiveLists.set('ak-ops', items.map(({ name, url }) => ({ name, url })));
  return out;
}

async function loadLolChampionsMap(): Promise<Record<string, string>> {
  const verRes = await fetch('https://ddragon.leagueoflegends.com/api/versions.json').catch(() => null);
  let version = '14.24.1';
  if (verRes && verRes.ok) {
    const versions = await verRes.json();
    if (Array.isArray(versions) && versions[0]) version = String(versions[0]);
  }
  const res = await fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`);
  if (!res.ok) return {};
  const json = await res.json();
  const out: Record<string, string> = {};
  const suggestions: { name: string; url: string }[] = [];
  for (const champ of Object.values<any>(json?.data || {})) {
    const id = String(champ?.id || '').trim();
    const name = String(champ?.name || '').trim();
    if (!id || !name) continue;
    const url = `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${id}.png`;
    out[name.toLowerCase()] = url;
    suggestions.push({ name, url });
  }
  suggestions.sort((a, b) => a.name.localeCompare(b.name));
  resolvedLiveLists.set('lol-champs', suggestions);
  return out;
}

async function loadBackendRosterMap(
  gameSlug: string,
  kind: 'CHARACTER' | 'WEAPON',
  cacheKey: string
): Promise<Record<string, string>> {
  const url = `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.visualAssets}/roster?gameSlug=${encodeURIComponent(gameSlug)}&kind=${kind}`;
  const res = await fetch(url);
  if (!res.ok) return {};
  const json = await res.json();
  const list = json?.data || [];
  const out: Record<string, string> = {};
  const suggestions: { name: string; url: string }[] = [];
  for (const item of Array.isArray(list) ? list : []) {
    const name = String(item?.name || '').trim();
    const img = String(item?.imageUrl || '').trim();
    if (!name || !img) continue;
    out[name.toLowerCase()] = img;
    suggestions.push({ name, url: img });
  }
  if (suggestions.length > 0) {
    resolvedLiveLists.set(cacheKey, suggestions);
  }
  return out;
}

async function loadValorantSkinMap(): Promise<Record<string, string>> {
  const res = await fetch('https://valorant-api.com/v1/weapons/skins');
  if (!res.ok) return {};
  const json = await res.json();
  const out: Record<string, string> = {};
  const suggestions: { name: string; url: string }[] = [];
  for (const skin of json?.data || []) {
    const rawName = String(skin.displayName || '').trim();
    const name = rawName.toLowerCase();
    const icon: string =
      skin.displayIcon ||
      skin.levels?.[0]?.displayIcon ||
      skin.chromas?.[0]?.displayIcon ||
      skin.chromas?.[0]?.fullRender ||
      '';
    if (name && icon) {
      out[name] = icon;
      if (name.includes('xenohunter')) out['xenohunter'] = icon;
      if (name.includes('rgx') && name.includes('blade')) out['rgx katana'] = icon;
      if (name.includes('reaver') && name.includes('karambit')) out['reaver karambit'] = icon;
      if (name.includes('champions 2023') && name.includes('kunai')) out['champions 2023 kunai'] = icon;
      if (name.includes('prelude to chaos vandal')) out['prelude to chaos'] = icon;
      if (!name.startsWith('standard') && !name.includes('random favorite') && name !== 'melee') {
        suggestions.push({ name: rawName, url: icon });
      }
    }
  }
  suggestions.sort((a, b) => a.name.localeCompare(b.name));
  resolvedLiveLists.set('valorant-skins', suggestions);
  return out;
}

async function loadZzzCharMap(): Promise<Record<string, string>> {
  const fromBackend = await loadBackendRosterMap('zenless-zone-zero', 'CHARACTER', 'zzz-chars').catch(() => ({}));
  if (Object.keys(fromBackend).length > 0) return fromBackend;

  const res = await fetch('https://api.hakush.in/zzz/data/character.json');
  if (!res.ok) return {};
  const data = await res.json();
  const out: Record<string, string> = {};
  const suggestions: { name: string; url: string }[] = [];
  for (const val of Object.values<any>(data || {})) {
    const rawEn = String(val?.EN || val?.code || '').trim();
    const en = rawEn.toLowerCase();
    const icon = val?.icon;
    if (en && icon) {
      const url = `https://api.hakush.in/zzz/UI/${icon}.webp`;
      out[en] = url;
      const firstWord = en.split(/\s+/)[0];
      if (firstWord.length >= 4 && !out[firstWord]) out[firstWord] = url;
      const lastWord = en.split(/\s+/).pop() || '';
      if (lastWord.length >= 4 && !out[lastWord]) out[lastWord] = url;
      suggestions.push({ name: rawEn, url });
    }
  }
  resolvedLiveLists.set('zzz-chars', suggestions);
  return out;
}

async function loadZzzWeaponMap(): Promise<Record<string, string>> {
  const fromBackend = await loadBackendRosterMap('zenless-zone-zero', 'WEAPON', 'zzz-weapons').catch(() => ({}));
  if (Object.keys(fromBackend).length > 0) return fromBackend;

  const res = await fetch('https://api.hakush.in/zzz/data/weapon.json');
  if (!res.ok) return {};
  const data = await res.json();
  const out: Record<string, string> = {};
  const suggestions: { name: string; url: string }[] = [];
  for (const val of Object.values<any>(data || {})) {
    const rawEn = String(val?.EN || '').trim();
    const en = rawEn.toLowerCase();
    const icon = val?.icon;
    if (en && icon) {
      const file = String(icon).split('/').pop()?.replace(/\.png$/i, '') || '';
      if (file) {
        const url = `https://api.hakush.in/zzz/UI/${file}.webp`;
        out[en] = url;
        suggestions.push({ name: rawEn, url });
      }
    }
  }
  resolvedLiveLists.set('zzz-weapons', suggestions);
  return out;
}

async function loadBlueArchiveMap(): Promise<Record<string, string>> {
  const res = await fetch('https://schaledb.com/data/en/students.json');
  if (!res.ok) return {};
  const data = await res.json();
  const out: Record<string, string> = {};
  const items: { name: string; url: string; rarity: number }[] = [];
  for (const stu of Object.values<any>(data || {})) {
    const id = stu?.Id;
    const rawName = String(stu?.Name || '').trim();
    const name = rawName.toLowerCase();
    if (id && name) {
      const url = `${BA_STUDENT_CDN}/${id}.webp`;
      out[name] = url;
      items.push({ name: rawName, url, rarity: Number(stu?.StarGrade || 0) });
    }
  }
  items.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  resolvedLiveLists.set('ba-students', items.map(({ name, url }) => ({ name, url })));
  return out;
}
