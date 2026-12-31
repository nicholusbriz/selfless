// One-off codemod: convert hardcoded theme hexes to palette tokens.
// Pass 1: UTIL-[#HEX] arbitrary Tailwind values -> UTIL-token
// Pass 2: quoted '#HEX' -> 'var(--token)' (conservative, line-guarded)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIRS = ['app', 'components', 'lib'];
const SKIP_DIRS = new Set(['node_modules', '.next', '.git']);
const SKIP_FILES = new Set([
  path.join('components', 'email'), // emails can't use CSS vars
  path.join('lib', 'messaging', 'chatThemes.ts'), // user-selectable chat theme presets
  path.join('lib', 'site-theme.ts'), // the palette definition itself
]);
const SKIP_SUBSTR = /canvas|getContext|fillStyle|strokeStyle/i;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?)$/.test(e.name)) out.push(p);
  }
  return out;
}

// ---------- brand token maps ----------
// surface-ish utils: bg, gradients, borders, accents
const SURFACE = {
  // core palette
  '1a2b4c': 'navy', 'c59b4c': 'gold', 'f7f6f2': 'background',
  'f3f4f6': 'muted', 'e4e1d8': 'border', 'f5eedc': 'accent',
  '7a5c1e': 'accent-foreground', '6b6f66': 'muted-foreground',
  '55705b': 'chart-3',
  // siteTheme brand family
  '12203b': 'deep-navy', '0d182c': 'navy-deep', '1a2d49': 'nav-surface',
  '223957': 'nav-surface-hover', '304763': 'nav-border',
  'b98a3e': 'brass', 'e8a33d': 'brass-light', 'f0b85c': 'brass-bright',
  'b8932e': 'brass-dark', 'fafaf7': 'surface-alt', 'f5f4f0': 'soft',
  'fafafa': 'soft', 'f9f9f7': 'soft', 'eef0eb': 'soft', 'dadcd3': 'line',
  '374151': 'body-ink', '6b7268': 'muted-ink', '8a9088': 'subtle',
  '4a6741': 'moss',
  // near-shades folded into nearest token
  '1a365d': 'deep-navy', '172033': 'deep-navy', '150f20': 'navy-deep',
  '2c3e5a': 'nav-surface', '3d4a61': 'nav-surface', '334155': 'nav-surface',
  '475569': 'nav-surface', '1e293b': 'navy-deep', '0f172a': 'navy-deep',
  'd4a84f': 'brass-light', 'e6c779': 'brass-light', '8a6328': 'brass-dark',
  'c4a000': 'brass', 'd97706': 'brass-dark', 'b45309': 'brass-dark',
  'eef3f8': 'muted', 'fafbfc': 'muted', 'f8fafc': 'muted', 'f1f5f9': 'muted',
  'f8f9fa': 'muted', 'e5e7eb': 'border', 'dadde3': 'border', 'e1e5ea': 'border',
  'dce1e7': 'border', 'e2e8f0': 'border', 'cbd5e1': 'border', 'd1d5db': 'border',
  '9ca3af': 'muted-foreground', '6b7280': 'muted-foreground', '7a8495': 'muted-foreground',
  '8a919c': 'muted-foreground', '94a8bd': 'muted-foreground', '64788a': 'muted-foreground',
  '687386': 'muted-foreground', '526075': 'muted-foreground', '4b5646': 'muted-foreground',
  '4b564c': 'muted-foreground', '94a3b8': 'muted-foreground', '64748b': 'muted-foreground',
};

// text-ish utils
const TEXT = {
  '1a2b4c': 'foreground', 'c59b4c': 'gold', 'f5eedc': 'accent',
  '7a5c1e': 'accent-foreground', '6b6f66': 'muted-foreground',
  '55705b': 'chart-3',
  '12203b': 'foreground', '0d182c': 'foreground', '1a365d': 'foreground',
  '172033': 'foreground', '374151': 'foreground', '4b5646': 'foreground',
  '4b564c': 'foreground', '526075': 'foreground',
  'b98a3e': 'brass', 'e8a33d': 'brass-light', 'f0b85c': 'brass-bright',
  'b8932e': 'brass-dark', 'd4a84f': 'brass-light', 'e6c779': 'brass-light',
  '8a6328': 'brass-dark', 'c4a000': 'brass', '4a6741': 'moss',
  '6b7268': 'muted-ink', '8a9088': 'subtle',
  '9ca3af': 'muted-foreground', '6b7280': 'muted-foreground',
  '7a8495': 'muted-foreground', '8a919c': 'muted-foreground',
  '94a8bd': 'muted-foreground', '64788a': 'muted-foreground',
  '687386': 'muted-foreground', '526075': 'muted-foreground',
  '94a3b8': 'muted-foreground', '64748b': 'muted-foreground',
};
const TEXT_LIGHT = {
  'ffffff': 'white', 'f7f6f2': 'white', 'f3f4f6': 'white', 'e4e1d8': 'white',
  'e2e8f0': 'white', 'cbd5e1': 'white', 'e5e7eb': 'white', 'dadde3': 'white',
  'e1e5ea': 'white', 'dce1e7': 'white', 'dadcd3': 'white', 'e5e5e5': 'white',
  'eef3f8': 'white', 'fafbfc': 'white', 'f8fafc': 'white', 'f1f5f9': 'white',
  'f8f9fa': 'white', 'f9f9f7': 'white', 'eef0eb': 'white', 'fafaf7': 'white',
  'f5f4f0': 'white', 'f5eedc': 'accent',
};

const SURFACE_UTILS = new Set(['bg', 'from', 'via', 'to', 'border', 'ring', 'divide', 'outline', 'accent', 'decoration']);
const TEXT_UTILS = new Set(['text', 'fill', 'stroke', 'caret']);

function tokenFor(util, hex) {
  const h = hex.toLowerCase();
  if (TEXT_UTILS.has(util)) {
    if (TEXT[h]) return TEXT[h];
    if (TEXT_LIGHT[h]) return TEXT_LIGHT[h];
    return null;
  }
  if (SURFACE_UTILS.has(util)) {
    if (h === 'ffffff') return util === 'bg' ? 'card' : 'white';
    return SURFACE[h] || null;
  }
  return null;
}

const clsRe = /\b([a-zA-Z][a-zA-Z0-9-]*)-\[#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\](\/[^\s'"`)\]}]+)?/g;

// ---------- Pass 2: quoted hex -> var(--token) ----------
const HEX2VAR = {};
// fix-ups: token names that differ from var names
const VAR_NAME = {
  navy: '--navy', gold: '--gold', background: '--background', muted: '--muted',
  border: '--border', accent: '--accent', 'accent-foreground': '--accent-foreground',
  'muted-foreground': '--muted-foreground', 'chart-3': '--chart-3', card: '--card',
  white: 'white', 'deep-navy': '--deep-navy', 'navy-deep': '--navy-deep',
  'nav-surface': '--nav-surface', 'nav-surface-hover': '--nav-surface-hover',
  'nav-border': '--nav-border', brass: '--brass', 'brass-light': '--brass-light',
  'brass-bright': '--brass-bright', 'brass-dark': '--brass-dark',
  'surface-alt': '--surface-alt', soft: '--soft', line: '--line',
  'body-ink': '--body-ink', 'muted-ink': '--muted-ink', subtle: '--subtle',
  moss: '--moss', foreground: '--foreground',
};
for (const h of Object.keys(SURFACE)) HEX2VAR['#' + h] = VAR_NAME[SURFACE[h]] ? `var(${VAR_NAME[SURFACE[h]]})` : `var(--${SURFACE[h]})`;
for (const h of Object.keys(TEXT)) if (!HEX2VAR['#' + h]) HEX2VAR['#' + h] = VAR_NAME[TEXT[h]] ? `var(${VAR_NAME[TEXT[h]]})` : `var(--${TEXT[h]})`;
for (const h of Object.keys(TEXT_LIGHT)) if (!HEX2VAR['#' + h]) HEX2VAR['#' + h] = 'white';
HEX2VAR['#1A2B4C'] = 'var(--navy)'; HEX2VAR['#1a2b4c'] = 'var(--navy)';
HEX2VAR['#C59B4C'] = 'var(--gold)'; HEX2VAR['#c59b4c'] = 'var(--gold)';
HEX2VAR['#FFFFFF'] = 'var(--card)'; HEX2VAR['#ffffff'] = 'var(--card)';

const quotedRe = /(['"])(#[0-9a-fA-F]{6})\1/g;

let filesChanged = 0, clsCount = 0, quotedCount = 0;
const changedFiles = [];

for (const dir of DIRS) {
  for (const file of walk(path.join(ROOT, dir))) {
    const rel = path.relative(ROOT, file);
    if (SKIP_FILES.has(rel)) continue;
    let src = fs.readFileSync(file, 'utf8');
    const before = src;

    src = src.replace(clsRe, (m, util, hex, suffix) => {
      const token = tokenFor(util, hex);
      if (!token) return m;
      clsCount++;
      return `${util}-${token}${suffix || ''}`;
    });

    if (!SKIP_SUBSTR.test(src)) {
      const lines = src.split('\n');
      src = lines.map((line) => {
        if (/==|!=|=>|\w="#|\w='#/.test(line)) return line;
        return line.replace(quotedRe, (m, q1, hex) => {
          const v = HEX2VAR[hex] || HEX2VAR[hex.toLowerCase()] || HEX2VAR['#' + hex.slice(1).toLowerCase()];
          if (!v || v === 'white') return m;
          quotedCount++;
          return `${q1}${v}${q1}`;
        });
      }).join('\n');
    }

    if (src !== before) {
      fs.writeFileSync(file, src);
      filesChanged++;
      changedFiles.push(rel);
    }
  }
}

console.log(`files changed: ${filesChanged}`);
console.log(`className conversions: ${clsCount}`);
console.log(`quoted conversions: ${quotedCount}`);
changedFiles.forEach((f) => console.log(' -', f));
