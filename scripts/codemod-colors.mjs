// Codemod: replace hardcoded hex colors in Tailwind arbitrary values
// with theme token utilities. Prefix-aware: bg-[#1A2B4C] -> bg-navy,
// but text-[#1A2B4C] -> text-foreground.
// Usage: node scripts/codemod-colors.mjs [--apply] [dir]
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const apply = process.argv.includes('--apply');
const dir = process.argv.find((a) => a.startsWith('app/')) || 'app/dashboard';

// hex (lowercase) -> { bg, text, border, other } token names
const MAP = {
  // navy brand surfaces / text
  '1a2b4c': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '12203b': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '1a365d': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '172033': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '2a2438': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '0f172a': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '1e293b': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '153475': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '14294a': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '263d66': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '0f2440': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '25344d': { bg: 'navy', text: 'foreground', border: 'navy', other: 'navy' },
  '334155': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  '475569': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  // gold brand accent
  'c59b4c': { bg: 'gold', text: 'gold', border: 'gold', other: 'gold' },
  'b98a3e': { bg: 'gold', text: 'gold', border: 'gold', other: 'gold' },
  'e8a33d': { bg: 'gold', text: 'gold', border: 'gold', other: 'gold' },
  'd4a84b': { bg: 'gold', text: 'gold', border: 'gold', other: 'gold' },
  'a67a34': { bg: 'gold', text: 'gold', border: 'gold', other: 'gold' },
  // light surfaces
  'f8f9fa': { bg: 'background', text: 'foreground', border: 'border', other: 'muted' },
  'f7f6f2': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'f3f4f6': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'f8fafc': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'f1f5f9': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'f7f8fa': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'eef2f8': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'eef1f5': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'e7edf3': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'e3e7ec': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'e2e6eb': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  'dfe5ec': { bg: 'muted', text: 'foreground', border: 'border', other: 'muted' },
  // borders / hairlines
  'e5e7eb': { bg: 'border', text: 'muted-foreground', border: 'border', other: 'border' },
  'e2e8f0': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  'e8ebef': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  'dadcd3': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  'dadde3': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  'cbd5e1': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  'd1d5db': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  'e7e6e1': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'border' },
  // muted text
  '6b7280': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '64748b': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '94a3b8': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '9ca3af': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '6b7268': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '8a9088': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '7a8495': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '7a8494': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '667085': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '6f7b8d': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '344054': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '4b5646': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '4b564c': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  'a79c8c': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  '6b6358': { bg: 'muted', text: 'muted-foreground', border: 'border', other: 'muted-foreground' },
  // warm accent tint (active states)
  'fbf7ee': { bg: 'accent', text: 'accent-foreground', border: 'border', other: 'accent' },
  'f5f0e8': { bg: 'accent', text: 'accent-foreground', border: 'border', other: 'accent' },
  'f1f1ec': { bg: 'accent', text: 'accent-foreground', border: 'border', other: 'accent' },
  // destructive / danger
  'dc2626': { bg: 'destructive', text: 'destructive', border: 'destructive', other: 'destructive' },
  'a4462f': { bg: 'chart-5', text: 'chart-5', border: 'chart-5', other: 'chart-5' },
  'a52121': { bg: 'destructive', text: 'destructive', border: 'destructive', other: 'destructive' },
  'b54732': { bg: 'destructive', text: 'destructive', border: 'destructive', other: 'destructive' },
  '8b3a24': { bg: 'destructive', text: 'destructive', border: 'destructive', other: 'destructive' },
  'f87171': { bg: 'destructive', text: 'destructive', border: 'destructive', other: 'destructive' },
  'fdf0f0': { bg: 'destructive/10', text: 'destructive', border: 'destructive/30', other: 'destructive/10' },
  'fca5a5': { bg: 'destructive/20', text: 'destructive', border: 'destructive/30', other: 'destructive' },
  'fbeeea': { bg: 'destructive/10', text: 'destructive', border: 'border', other: 'destructive/10' },
  // chart / status colors (exact brand matches)
  '55705b': { bg: 'chart-3', text: 'chart-3', border: 'chart-3', other: 'chart-3' },
  '3182ce': { bg: 'chart-4', text: 'chart-4', border: 'chart-4', other: 'chart-4' },
  '17734b': { bg: 'chart-3', text: 'chart-3', border: 'chart-3', other: 'chart-3' },
  '2f6b45': { bg: 'chart-3', text: 'chart-3', border: 'chart-3', other: 'chart-3' },
};

// utility prefixes we rewrite: `prefix-[#hex]` -> `prefix-token`
const PREFIXES = [
  'bg', 'text', 'border', 'ring', 'from', 'via', 'to',
  'fill', 'stroke', 'divide', 'placeholder', 'caret',
  'decoration', 'outline', 'accent',
];

const files = execSync(
  `git ls-files "${dir}"`,
  { encoding: 'utf8' },
)
  .split('\n')
  .filter((f) => /\.(tsx?|jsx?)$/.test(f) && f.trim());

const stats = {};
let totalReplacements = 0;

for (const file of files) {
  const abs = path.resolve(file);
  let src = readFileSync(abs, 'utf8');
  let out = src;
  let fileChanges = 0;

  for (const prefix of PREFIXES) {
    const re = new RegExp(`${prefix}(-[trblxy])?-\\[#([0-9a-fA-F]{6})\\]`, 'g');
    out = out.replace(re, (match, side, hex) => {
      const key = hex.toLowerCase();
      const entry = MAP[key];
      if (!entry) return match;
      // choose token bucket by prefix kind
      let bucket = 'other';
      if (prefix === 'bg') bucket = 'bg';
      else if (prefix === 'text' || prefix === 'placeholder' || prefix === 'caret' || prefix === 'decoration') bucket = 'text';
      else if (prefix === 'border' || prefix === 'divide' || prefix === 'outline' || prefix === 'ring') bucket = 'border';
      const token = entry[bucket] || entry.other;
      const sidePart = side || '';
      stats[`${prefix}${sidePart}-[${key}] -> ${prefix}${sidePart}-${token}`] =
        (stats[`${prefix}${sidePart}-[${key}] -> ${prefix}${sidePart}-${token}`] || 0) + 1;
      fileChanges++;
      totalReplacements++;
      return `${prefix}${sidePart}-${token}`;
    });
  }

  // literal bg-white / border-white on surfaces -> card-aware tokens
  out = out.replace(/\bbg-white\b(?!\/)/g, (m) => {
    stats['bg-white -> bg-card'] = (stats['bg-white -> bg-card'] || 0) + 1;
    fileChanges++; totalReplacements++;
    return 'bg-card';
  });
  out = out.replace(/\bborder-white\b(?!\/)/g, (m) => {
    stats['border-white -> border-card'] = (stats['border-white -> border-card'] || 0) + 1;
    fileChanges++; totalReplacements++;
    return 'border-card';
  });

  if (out !== src) {
    if (apply) writeFileSync(abs, out);
    console.log(`${apply ? 'UPDATED' : 'WOULD UPDATE'} ${file} (${fileChanges})`);
  }
}

console.log(`\n${apply ? 'Applied' : 'Would apply'} ${totalReplacements} replacements across ${files.length} files`);
console.log('\nTop mappings:');
Object.entries(stats)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 40)
  .forEach(([k, v]) => console.log(`  ${v}x  ${k}`));
