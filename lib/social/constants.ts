// lib/social/constants.ts
// Shared tech-center hue map.

export const TECH_CENTER_HUES: Record<string, string> = {
  'Freedom City Tech Center': 'var(--chart-3)',
  'Kampala Central': '#3E5C76',
  'Gulu Hub': '#7C3AED',
  'Mbarara Tech': 'var(--brass)',
  'Jinja Center': '#A4462F',
};

export function getTechCenterHue(name?: string): string {
  if (!name) return 'var(--muted-foreground)';
  if (TECH_CENTER_HUES[name]) return TECH_CENTER_HUES[name];

  const palette = ['var(--chart-3)', '#3E5C76', '#7C3AED', 'var(--brass)', '#A4462F', '#0F766E'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}
