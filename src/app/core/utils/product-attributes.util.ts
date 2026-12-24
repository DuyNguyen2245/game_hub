export interface FormattedAttribute {
  key: string;
  icon: string;
  label: string;
  displayValue: string;
}

interface AttributeMeta {
  icon: string;
  label: string;
  format?: (val: unknown) => string;
}

function formatNumber(val: unknown): string {
  const num = Number(val);
  return Number.isFinite(num) ? num.toLocaleString('vi-VN') : String(val);
}

const ATTRIBUTE_META: Record<string, AttributeMeta> = {
  ar: { icon: '⚔️', label: 'Adventure Rank (AR)', format: v => `AR ${v}` },
  trailblaze_level: { icon: '🚂', label: 'Cấp Khai Phá (TB)', format: v => `TB ${v}` },
  union_level: { icon: '🌊', label: 'Union Level (UL)', format: v => `UL ${v}` },
  ik: { icon: '📺', label: 'Cấp Inter-Knot (IK)', format: v => `IK ${v}` },
  level: { icon: '📈', label: 'Cấp độ tài khoản', format: v => `Level ${v}` },
  rank: { icon: '🏆', label: 'Mức Rank' },
  skins: { icon: '🎨', label: 'Số lượng Skin', format: v => `${formatNumber(v)} skin` },
  five_star_chars: { icon: '⭐', label: 'Tổng nhân vật 5★', format: v => `${formatNumber(v)} nhân vật` },
  six_star_ops: { icon: '⭐', label: 'Tổng Operator 6★', format: v => `${formatNumber(v)} operator` },
  ssr: { icon: '🌟', label: 'Số Servant SSR', format: v => `${formatNumber(v)} SSR` },
  primogems: { icon: '💎', label: 'Nguyên Thạch', format: formatNumber },
  stellar_jade: { icon: '💎', label: 'Ngọc Ánh Sao', format: formatNumber },
  astrite: { icon: '💎', label: 'Astrite', format: formatNumber },
  polychrome: { icon: '💎', label: 'Polychrome', format: formatNumber },
  orundum: { icon: '💎', label: 'Orundum', format: formatNumber },
  sq: { icon: '💎', label: 'Saint Quartz', format: formatNumber },
  gems: { icon: '💎', label: 'Gems', format: formatNumber },
  cubes: { icon: '🧊', label: 'Wisdom Cubes', format: formatNumber },
  pulls: { icon: '🎫', label: 'Vé quay giới hạn', format: v => `${formatNumber(v)} vé` },
  tickets: { icon: '🎫', label: 'Summon Tickets', format: v => `${formatNumber(v)} vé` },
  drm: { icon: '🔑', label: 'Nền tảng kích hoạt (DRM)' },
  edition: { icon: '📀', label: 'Phiên bản' },
  duration_days: { icon: '⏳', label: 'Thời hạn hiệu lực', format: v => `${formatNumber(v)} ngày` },
  reward: { icon: '🎁', label: 'Phần thưởng nhận được' },
  currency: { icon: '🪙', label: 'Đơn vị tiền tệ' },
  amount: { icon: '🔢', label: 'Số lượng nạp', format: formatNumber },
  server: { icon: '🌐', label: 'Server áp dụng' }
};

function humanizeAttributeKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

function defaultFormatValue(val: unknown): string {
  if (typeof val === 'boolean') return val ? 'Có' : 'Không';
  if (typeof val === 'number') return val.toLocaleString('vi-VN');
  if (Array.isArray(val)) return val.join(', ');
  if (val && typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

export function formatProductAttributes(attributes?: Record<string, unknown> | null): FormattedAttribute[] {
  if (!attributes || typeof attributes !== 'object') return [];

  return Object.entries(attributes)
    .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== '')
    .map(([rawKey, val]) => {
      const key = rawKey.toLowerCase();
      const meta = ATTRIBUTE_META[key];
      return {
        key: rawKey,
        icon: meta?.icon ?? '🔖',
        label: meta?.label ?? humanizeAttributeKey(rawKey),
        displayValue: meta?.format ? meta.format(val) : defaultFormatValue(val)
      };
    });
}

export function getStockUnitLabel(type?: string): string {
  switch (type) {
    case 'GAME_KEY': return 'key';
    case 'ITEM_CODE': return 'mã';
    default: return 'acc';
  }
}
