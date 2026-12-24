export interface ParsedSecretField {
  icon: string;
  label: string;
  value: string;
  isSensitive?: boolean;
}

export function parseSecretFields(raw: string): ParsedSecretField[] {
  if (!raw || !raw.trim()) {
    return [];
  }

  const trimmed = raw.trim();

  const segments = trimmed.includes('|') || trimmed.includes('\n')
    ? trimmed.split(/\s*\|\s*|\r?\n/).map(s => s.trim()).filter(Boolean)
    : [trimmed];

  if (segments.length === 1) {
    const single = segments[0];
    const colonParts = single.split(':');
    if (colonParts.length === 2 && !colonParts[0].includes(' ') && colonParts[0].length > 2) {
      return [
        { icon: '👤', label: 'Tài khoản', value: colonParts[0].trim() },
        { icon: '🔑', label: 'Mật khẩu', value: colonParts[1].trim(), isSensitive: true }
      ];
    }
  }

  return segments.map(seg => {
    const idx = seg.indexOf(':');
    if (idx > 0 && idx < 28) {
      const rawKey = seg.slice(0, idx).trim();
      const val = seg.slice(idx + 1).trim();
      if (val) {
        return mapKeyToField(rawKey, val);
      }
    }
    return { icon: '🔐', label: 'Thông tin', value: seg };
  });
}

function mapKeyToField(rawKey: string, value: string): ParsedSecretField {
  const k = rawKey.toLowerCase();
  if (k === 'tk' || k === 'user' || k === 'username' || k === 'account' || k === 'riotid' || k === 'yostarmail') {
    return { icon: '👤', label: rawKey.toUpperCase() === 'RIOTID' ? 'Riot ID' : 'Tài khoản', value };
  }
  if (k === 'mk' || k === 'pass' || k === 'password') {
    return { icon: '🔑', label: 'Mật khẩu', value, isSensitive: true };
  }
  if (k === 'mk mail' || k === 'mail pass' || k === 'email pass') {
    return { icon: '🔐', label: 'Mật khẩu Email', value, isSensitive: true };
  }
  if (k === 'mail' || k === 'email') {
    return { icon: '📧', label: 'Email liên kết', value };
  }
  if (k === 'server' || k === 'region') {
    return { icon: '🌐', label: k === 'server' ? 'Máy chủ' : 'Khu vực', value };
  }
  if (k === 'key' || k === 'code' || k === 'riotpin' || k === 'giftcardjp') {
    return { icon: '🎟️', label: 'Mã kích hoạt', value };
  }
  if (k === 'drm' || k === 'redeem' || k === 'doi tai' || k === 'nap tai') {
    return { icon: '📌', label: 'Cách kích hoạt', value };
  }
  return { icon: '📋', label: rawKey, value };
}
