// Brand palette — values live in app/globals.css (:root) as CSS variables.
// Edit colors there; these resolve at runtime in any CSS context.
export const siteTheme = {
  navy: "var(--deep-navy)",
  navyDeep: "var(--navy-deep)",
  navSurface: "var(--nav-surface)",
  navSurfaceHover: "var(--nav-surface-hover)",
  navBorder: "var(--nav-border)",
  brass: "var(--brass)",
  brassLight: "var(--brass-light)",
  brassBright: "var(--brass-bright)",
  brassDark: "var(--brass-dark)",
  white: "#FFFFFF",
  softWhite: "var(--background)",
  page: "var(--background)",
  surface: "var(--surface-alt)",
  soft: "var(--soft)",
  border: "var(--line)",
  ink: "var(--deep-navy)",
  body: "var(--body-ink)",
  muted: "var(--muted-ink)",
  subtle: "var(--subtle)",
  moss: "var(--moss)",
} as const;
