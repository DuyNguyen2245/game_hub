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

  // Strip legacy "ENC::" / "ENC:" prefix if present
  const cleaned = raw.trim().replace(/^ENC:+/i, '').trim();
  if (!cleaned) {
    return [];
  }

  // Handle legacy "//" separated format: USER_xxx//PASS_yyy//MAIL_zzz
  if (cleaned.includes('//')) {
    const parts = cleaned.split('//').map(p => p.trim()).filter(Boolean);
    if (parts.length > 0) {
      return parts.map(part => parseUnderscoreOrColonSegment(part));
    }
  }

  // Handle "|" or newline separated format: TK: xxx | MK: yyy | Mail: zzz
  const segments = cleaned.includes('|') || cleaned.includes('\n')
    ? cleaned.split(/\s*\|\s*|\r?\n/).map(s => s.trim()).filter(Boolean)
    : [cleaned];

  if (segments.length === 1) {
    const single = segments[0];

    // Single prefixed token like KEY_XXXX or USER_XXXX
    const prefixed = tryParseUnderscorePrefix(single);
    if (prefixed) {
      return [prefixed];
    }

    // Simple username:password (without known key prefix)
    const colonParts = single.split(':');
    if (colonParts.length === 2 && !colonParts[0].includes(' ') && colonParts[0].length > 2) {
      const possibleKey = colonParts[0].trim().toLowerCase();
      const knownKeys = ['tk', 'user', 'username', 'account', 'riotid', 'yostarmail', 'mk', 'pass', 'password', 'mail', 'email', 'key', 'code', 'server', 'region', 'drm'];
      if (!knownKeys.includes(possibleKey)) {
        return [
          { icon: '👤', label: 'Tài khoản', value: colonParts[0].trim() },
          { icon: '🔑', label: 'Mật khẩu', value: colonParts[1].trim(), isSensitive: true }
        ];
      }
    }
  }

  return segments.map(seg => parseUnderscoreOrColonSegment(seg));
}

function parseUnderscoreOrColonSegment(seg: string): ParsedSecretField {
  const prefixed = tryParseUnderscorePrefix(seg);
  if (prefixed) {
    return prefixed;
  }

  const idx = seg.indexOf(':');
  if (idx > 0 && idx < 28) {
    const rawKey = seg.slice(0, idx).trim();
    const val = seg.slice(idx + 1).trim();
    if (val) {
      return mapKeyToField(rawKey, val);
    }
  }
  return { icon: '🔐', label: 'Thông tin', value: seg };
}

function tryParseUnderscorePrefix(seg: string): ParsedSecretField | null {
  const match = seg.match(/^(USER|USERNAME|TK|ACC|ACCOUNT|PASS|PASSWORD|MK|PWD|MAILPASS|EMAILPASS|MAIL_PASS|MAIL|EMAIL|KEY|CODE|SERVER|REGION)_(.+)$/i);
  if (!match) return null;
  const key = match[1].toUpperCase();
  const value = match[2].trim();
  if (!value) return null;

  switch (key) {
    case 'USER':
    case 'USERNAME':
    case 'TK':
    case 'ACC':
    case 'ACCOUNT':
      return { icon: '👤', label: 'Tài khoản', value };
    case 'PASS':
    case 'PASSWORD':
    case 'MK':
    case 'PWD':
      return { icon: '🔑', label: 'Mật khẩu', value, isSensitive: true };
    case 'MAILPASS':
    case 'EMAILPASS':
    case 'MAIL_PASS':
      return { icon: '🔐', label: 'Mật khẩu Email', value, isSensitive: true };
    case 'MAIL':
    case 'EMAIL':
      return { icon: '📧', label: 'Email liên kết', value };
    case 'KEY':
    case 'CODE':
      return { icon: '🎟️', label: 'Mã kích hoạt', value };
    case 'SERVER':
      return { icon: '🌐', label: 'Máy chủ', value };
    case 'REGION':
      return { icon: '🌐', label: 'Khu vực', value };
    default:
      return null;
  }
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
