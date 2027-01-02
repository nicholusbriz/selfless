"use client";

import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { siteTheme } from "@/lib/site-theme";

const COLORS = siteTheme;

type Countdown = {
  christmas: number;
  newYear: number;
  year: number;
  welcomeYear: number;
};

type Season = "christmas" | "newyear" | "newyear-eve";

const NEW_YEAR_VIBES = [
  "A brand-new year begins — fresh starts, bold dreams, and endless possibilities await the Selfless community. Here's to everything ahead.",
  "Cheers to new beginnings! May this year bring you growth, good health, and goals worth chasing.",
  "New year, new energy. Step into {year} ready to learn, lead, and achieve your best.",
  "Grateful for the journey, excited for what's next. The Selfless community is ready to make {year} unforgettable.",
  "Wishing you a year full of wins — big and small. Here's to brighter days ahead for every one of us.",
  "Out with the old, in with the new! May {year} bring you everything you've been working toward.",
  "Here's to fresh pages, new ambitions, and a year that rewards every effort you put in.",
  "The best is yet to come. Welcome to {year} — a year of growth, connection, and countless possibilities.",
];

const CHRISTMAS_VIBES = [
  "Celebrating the season of giving, gratitude and new beginnings. Wishing the entire Selfless community a blessed festive season.",
  "May this season fill your heart with joy and your days with warmth. Happy holidays from the Selfless family.",
  "Gratitude, togetherness, and good cheer — wishing every member of the Selfless community a wonderful Christmas.",
];

/* ---------------------------------- utils --------------------------------- */

const seededRandom = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const round = (value: number) => Number(value.toFixed(3));

const DAY_MS = 86_400_000;

function getCountdown(): Countdown {
  const now = new Date();
  const year = now.getFullYear();

  // Today's local-midnight expressed as a UTC timestamp so date math is stable.
  const todayUTC = Date.UTC(year, now.getMonth(), now.getDate());

  const thisChristmas = Date.UTC(year, 11, 25);
  const christmas =
    todayUTC > thisChristmas ? Date.UTC(year + 1, 11, 25) : thisChristmas;

  const thisNewYear = Date.UTC(year + 1, 0, 1);
  const newYear =
    todayUTC > thisNewYear ? Date.UTC(year + 2, 0, 1) : thisNewYear;
  const welcomeYear =
    now.getMonth() === 0 && now.getDate() <= 7
      ? year
      : new Date(newYear).getUTCFullYear();

  return {
    christmas: Math.ceil((christmas - todayUTC) / DAY_MS),
    newYear: Math.ceil((newYear - todayUTC) / DAY_MS),
    // The year of the New Year date we're counting toward.
    year: new Date(newYear).getUTCFullYear(),
    welcomeYear,
  };
}

function getSeason(now = new Date()): Season {
  const month = now.getMonth();
  const day = now.getDate();

  // Dec 26–31: Christmas just passed — pivot to New Year.
  if (month === 11 && day > 25) return "newyear";
  // Jan 1–7: New Year celebration window.
  if (month === 0 && day <= 7) return "newyear";
  // Everything else: Christmas countdown.
  return "christmas";
}

/* ------------------------------- tree geometry ---------------------------- */

/**
 * Tree tiers, expressed in normalized container units.
 * Each tier is a triangle. `bottom` / `height` / `width` are fractions of the
 * container. Order matters: index 0 is the bottom (widest) tier.
 */
const TREE_TIERS = [
  { bottom: 0.06, height: 0.36, width: 1.0,  light: "#2FA66F", dark: "#134A30" },
  { bottom: 0.18, height: 0.36, width: 0.86, light: "#37B57E", dark: "#175437" },
  { bottom: 0.32, height: 0.34, width: 0.68, light: "#43C48C", dark: "#1B5E3F" },
  { bottom: 0.46, height: 0.3,  width: 0.46, light: "#4FD49A", dark: "#1F6B48" },
] as const;

type TreeLight = {
  id: number;
  top: string;
  left: string;
  color: string;
  delay: string;
  duration: string;
};

/**
 * Place tree lights *inside* the triangle geometry so they visually belong to
 * the foliage instead of floating in empty space.
 */
function buildTreeLights(count: number): TreeLight[] {
  const palette = ["#FFD166", "#EF476F", "#06D6A0", "#7FB3D5", "#F5E6C8"];

  return Array.from({ length: count }, (_, i) => {
    const tier = TREE_TIERS[Math.floor(seededRandom(i * 31 + 1) * TREE_TIERS.length)];
    // Position along the tier's vertical extent (0 = tip, 1 = base).
    const v = 0.18 + seededRandom(i * 31 + 2) * 0.78;
    // Horizontal spread within the valid half-width at this height.
    const spread = (seededRandom(i * 31 + 3) - 0.5) * 1.7; // ~[-0.85, 0.85]

    const halfWidth = (tier.width / 2) * v;
    const leftPct = 50 + spread * halfWidth * 100;
    const topPct =
      (1 - tier.bottom - v * tier.height) * 100;

    return {
      id: i,
      top: `${round(topPct)}%`,
      left: `${round(leftPct)}%`,
      color: palette[i % palette.length],
      delay: `${round(seededRandom(i * 31 + 4) * 3)}s`,
      duration: `${round(1.6 + seededRandom(i * 31 + 5) * 2)}s`,
    };
  });
}

/* --------------------------------- hooks ---------------------------------- */

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

function useHeaderHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;

    const measure = () =>
      setHeight(header.getBoundingClientRect().height);

    measure();

    // ResizeObserver covers responsive breakpoints; no need for a scroll
    // listener, which would only add layout-thrash risk.
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  return height;
}

/**
 * Ticks once per second. Schedules the next tick against the wall clock so the
 * display never drifts even if the tab was backgrounded.
 */
function useLiveClock() {
  const [timeLabel, setTimeLabel] = useState("");

  useEffect(() => {
    let timeout: number;

    const tick = () => {
      const now = new Date();
      setTimeLabel(
        now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }),
      );
      // Align to the next whole second to avoid drift.
      timeout = window.setTimeout(tick, 1000 - (Date.now() % 1000));
    };

    tick();
    return () => window.clearTimeout(timeout);
  }, []);

  return timeLabel;
}

/* ------------------------------- component -------------------------------- */

export default function ChristmasHero() {
  const [mounted, setMounted] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");
  const [countdown, setCountdown] = useState<Countdown | null>(null);
  const [season, setSeason] = useState<Season>("christmas");
  const [vibeIndex, setVibeIndex] = useState(0);

  const reducedMotion = useReducedMotion();
  const headerHeight = useHeaderHeight();
  const timeLabel = useLiveClock();

  /* --------------------------- memoized decoration -------------------------- */

  const snowflakes = useMemo(() => {
    if (reducedMotion) return [];
    return Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${round(seededRandom(i * 7 + 1) * 100)}%`,
      size: `${round(2 + seededRandom(i * 7 + 2) * 3)}px`,
      delay: `${round(seededRandom(i * 7 + 3) * 16)}s`,
      duration: `${round(12 + seededRandom(i * 7 + 4) * 14)}s`,
      drift: `${round((seededRandom(i * 7 + 5) - 0.5) * 90)}px`,
      opacity: round(0.25 + seededRandom(i * 7 + 6) * 0.5),
    }));
  }, [reducedMotion]);

  const stars = useMemo(() => {
    if (reducedMotion) return [];
    return Array.from({ length: 32 }, (_, i) => ({
      id: i,
      left: `${round(seededRandom(i * 11 + 1) * 100)}%`,
      top: `${round(seededRandom(i * 11 + 2) * 85)}%`,
      size: `${round(1 + seededRandom(i * 11 + 3) * 1.5)}px`,
      delay: `${round(seededRandom(i * 11 + 4) * 5)}s`,
      duration: `${round(3 + seededRandom(i * 11 + 5) * 4)}s`,
    }));
  }, [reducedMotion]);

  const lights = useMemo(
    () =>
      Array.from({ length: 13 }, (_, i) => ({
        id: i,
        delay: `${round(seededRandom(i * 17 + 1) * 3)}s`,
        duration: `${round(2 + seededRandom(i * 17 + 2) * 2)}s`,
        color: ["var(--brass-light)", "#F5E6C8", "#D8B66A", "var(--card)"][i % 4],
      })),
    [],
  );

  const treeLights = useMemo(
    () => (reducedMotion ? [] : buildTreeLights(16)),
    [reducedMotion],
  );

  /* ------------------------------ date effects ----------------------------- */

  useEffect(() => {
    setMounted(true);

    const update = () => {
      const now = new Date();

      setTodayLabel(
        now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
      );
      setCountdown(getCountdown());
      setSeason(getSeason(now));
    };

    update();

    // Recompute at the top of every hour — cheap and keeps day counters exact.
    const interval = window.setInterval(update, 60 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  /* ------------------------- rotating message vibes ------------------------ */

  useEffect(() => {
    if (season === "christmas") return;

    const vibes = season === "newyear" ? NEW_YEAR_VIBES : CHRISTMAS_VIBES;
    const interval = window.setInterval(() => {
      setVibeIndex((i) => (i + 1) % vibes.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [season]);

  /* -------------------------------- derived -------------------------------- */

  const showTree = season === "christmas";
  const stats = [
    { value: countdown?.christmas, label: "Days to Christmas" },
    {
      value: countdown?.newYear,
      label: `Days to ${countdown?.year ?? "New Year"}`,
    },
  ];

  const headline =
    season === "newyear"
      ? `Welcome to ${countdown?.welcomeYear ?? new Date().getFullYear() + 1}`
      : countdown
        ? `Countdown to ${countdown.year}`
        : "A Season of Joy";

  const vibes = season === "newyear" ? NEW_YEAR_VIBES : CHRISTMAS_VIBES;
  const subline = (vibes[vibeIndex % vibes.length] ?? vibes[0]).replaceAll(
    "{year}",
    String(countdown?.welcomeYear ?? countdown?.year ?? new Date().getFullYear() + 1),
  );

  /* --------------------------------- render -------------------------------- */

  return (
    <section
      aria-label="Christmas and New Year countdown"
      className="christmas-hero relative isolate flex min-h-[200px] w-full items-center overflow-hidden sm:min-h-[230px]"
      style={{ paddingTop: mounted ? headerHeight + 12 : 120 }}
    >
      {/* Screen-reader-only live region for the countdown. */}
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {countdown
          ? `${countdown.christmas} days to Christmas. ${countdown.newYear} days to ${countdown.year}.`
          : "Countdown loading."}
      </p>

      {/* MAIN BACKGROUND */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20"
        style={{
          background:
            "linear-gradient(115deg, #071322 0%, #0B1D2B 42%, #10382D 100%)",
        }}
      />

      {/* AURORA LIGHT */}
      {showTree && (
        <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
          <div className="aurora aurora-one" />
          <div className="aurora aurora-two" />
          <div className="aurora aurora-three" />
        </div>
      )}

      {/* DISTANT STARS */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {stars.map((star) => (
          <span
            key={star.id}
            className="christmas-star absolute rounded-full bg-white"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: star.delay,
              animationDuration: star.duration,
            }}
          />
        ))}
      </div>

      {/* FALLING SNOW */}
      {showTree && snowflakes.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {snowflakes.map((flake) => (
            <span
              key={flake.id}
              className="snowflake absolute -top-3 rounded-full bg-white"
              style={
                {
                  left: flake.left,
                  width: flake.size,
                  height: flake.size,
                  opacity: flake.opacity,
                  animationDelay: flake.delay,
                  animationDuration: flake.duration,
                  "--snow-drift": flake.drift,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* WARM CORNER VIGNETTE (more visible than before) */}
      {showTree && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-10 h-80 w-80 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(232,163,61,0.22), transparent 70%)",
            filter: "blur(6px)",
          }}
        />
      )}

      {/* BOTTOM GARLAND */}
      {showTree && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex h-5 items-start justify-between px-5 sm:px-10"
        >
          <div
            className="absolute left-0 right-0 top-[3px] h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)",
            }}
          />
          {lights.map((light) => (
            <span
              key={light.id}
              className="christmas-light relative z-10 h-2 w-2 rounded-full"
              style={
                {
                  backgroundColor: light.color,
                  boxShadow: `0 0 8px ${light.color}99`,
                  animationDelay: light.delay,
                  animationDuration: light.duration,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* CONTENT */}
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5 pb-4 pt-6 sm:px-8 sm:pb-6 lg:px-10">
        <div className="flex flex-col gap-5">
          <div className="flex flex-row items-center gap-4 sm:gap-8">
            {/* GREETING */}
            <div className="christmas-enter min-w-0 flex-1">
              <div className="mb-2 flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    background: COLORS.brassLight,
                    boxShadow: "0 0 9px rgba(232,163,61,0.8)",
                  }}
                />
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.24em] sm:text-[11px]"
                  style={{ color: COLORS.brassLight }}
                >
                  Selfless Student Portal
                </p>
              </div>

              <h2
                className="text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.08] tracking-[-0.045em] text-white"
                style={{
                  textShadow:
                    "0 2px 24px rgba(0,0,0,0.55), 0 0 40px rgba(232,163,61,0.35)",
                  textWrap: "balance",
                }}
              >
                {headline}
              </h2>

              {mounted && todayLabel && (
                <p className="mt-2 text-[11px] font-medium tracking-[0.09em] text-white/55 sm:text-[12px]">
                  Today is {todayLabel}
                  {timeLabel && (
                    <span className="tabular-nums"> · {timeLabel}</span>
                  )}
                </p>
              )}

              <p className="mt-3 max-w-[480px] text-[13px] leading-relaxed text-white/90 sm:mt-4 sm:text-[15px]">
                <span key={vibeIndex} className="vibe-text inline-block">
                  {subline}
                </span>
              </p>

              {/* COUNTDOWN PANEL */}
              {season !== "newyear" && (
                <div
                  className="mt-3 inline-flex flex-col gap-2.5 rounded-xl border px-4 py-3 sm:px-5"
                  style={{
                    backgroundColor: "rgba(13,24,44,0.55)",
                    borderColor: "rgba(232,163,61,0.35)",
                    backdropFilter: "blur(8px)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
                  }}
                >
                  <p
                    className="text-[9px] font-bold uppercase tracking-[0.28em] sm:text-[10px]"
                    style={{ color: COLORS.brassLight }}
                  >
                    Merry Christmas &amp; Happy New Year
                  </p>

                  <div
                    className="flex items-center gap-4 sm:gap-8"
                    aria-hidden="true"
                  >
                    {stats.map((stat) => (
                      <div
                        key={stat.label}
                        className="min-w-[56px] text-left sm:min-w-[84px]"
                      >
                        <div
                          className="font-mono text-[clamp(1.5rem,3vw,2.2rem)] font-semibold leading-none tracking-[-0.05em] tabular-nums text-white"
                          style={{ textShadow: "0 2px 14px rgba(0,0,0,0.5)" }}
                        >
                          {stat.value ?? "--"}
                        </div>

                        <div
                          className="mt-1.5 h-px w-6"
                          style={{ backgroundColor: COLORS.brassLight }}
                        />

                        <p className="mt-1.5 text-[9px] font-semibold uppercase leading-tight tracking-[0.14em] text-white/55 sm:text-[10px]">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* CHRISTMAS TREE */}
            {showTree && (
              <div
                className="christmas-enter flex w-[32%] shrink-0 items-center justify-center sm:w-1/3"
                style={{ animationDelay: "140ms" }}
              >
                <ChristmasTree lights={treeLights} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* COMPONENT ANIMATIONS */}
      <style jsx>{`
        .christmas-enter {
          opacity: 0;
          animation: enter 850ms cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
        }

        .aurora {
          position: absolute;
          width: 55%;
          height: 150%;
          top: -40%;
          filter: blur(65px);
          border-radius: 50%;
          opacity: 0.17;
        }

        .aurora-one {
          left: -15%;
          background: #1d8060;
          animation: aurora-one 18s ease-in-out infinite alternate;
        }

        .aurora-two {
          right: -15%;
          background: #c18b39;
          opacity: 0.11;
          animation: aurora-two 22s ease-in-out infinite alternate;
        }

        .aurora-three {
          left: 35%;
          top: 60%;
          width: 35%;
          height: 80%;
          background: #247c76;
          opacity: 0.12;
          animation: aurora-one 20s ease-in-out infinite alternate-reverse;
        }

        .christmas-star {
          opacity: 0.25;
          animation: twinkle 4s ease-in-out infinite alternate;
        }

        .snowflake {
          animation: snowfall linear infinite;
        }

        .christmas-light {
          animation: light-glow ease-in-out infinite alternate;
        }

        .vibe-text {
          animation: vibe-fade 700ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
        }

        @keyframes vibe-fade {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @keyframes enter {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @keyframes snowfall {
          from { transform: translate3d(0, -15px, 0); }
          to   { transform: translate3d(var(--snow-drift), 230px, 0); }
        }

        @keyframes twinkle {
          from { opacity: 0.15; transform: scale(0.8); }
          to   { opacity: 0.8;  transform: scale(1.3); }
        }

        @keyframes light-glow {
          from { opacity: 0.45; transform: scale(0.85); }
          to   { opacity: 1;    transform: scale(1.2); }
        }

        @keyframes aurora-one {
          from { transform: translate3d(-5%, 0, 0) rotate(-12deg) scale(1); }
          to   { transform: translate3d(12%, 10%, 0) rotate(12deg) scale(1.2); }
        }

        @keyframes aurora-two {
          from { transform: translate3d(8%, -5%, 0) scale(1); }
          to   { transform: translate3d(-12%, 12%, 0) scale(1.25); }
        }

        @media (prefers-reduced-motion: reduce) {
          .christmas-enter,
          .aurora,
          .christmas-star,
          .snowflake,
          .christmas-light,
          .vibe-text {
            animation: none !important;
          }
          .christmas-enter {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}

/* ---------------------------- tree sub-component -------------------------- */

function ChristmasTree({ lights }: { lights: TreeLight[] }) {
  return (
    <div className="relative h-[190px] w-[120px] sm:h-[240px] sm:w-[150px]">
      {/* Interior glow — lifts the tree off the background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(232,163,61,0.22), transparent 70%)",
          filter: "blur(18px)",
        }}
      />

      {/* STAR */}
      <div
        className="christmas-star absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 sm:h-5 sm:w-5"
        style={{
          background: "linear-gradient(135deg, #FFE9A8 0%, #E8A33D 100%)",
          clipPath:
            "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)",
          filter: "drop-shadow(0 0 6px #FFD166) drop-shadow(0 0 14px #E8A33D88)",
        }}
      />

      {/* TIERS — gradient + rim light + drop shadow */}
      {TREE_TIERS.map((tier, i) => (
        <div
          key={i}
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            bottom: `${tier.bottom * 100}%`,
            height: `${tier.height * 100}%`,
            width: `${tier.width * 100}%`,
            background: `linear-gradient(160deg, ${tier.light} 0%, ${tier.dark} 100%)`,
            clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
            filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.25))",
          }}
        />
      ))}

      {/* TRUNK */}
      <div
        className="absolute bottom-0 left-1/2 h-[13%] w-[12%] -translate-x-1/2 rounded-sm"
        style={{
          background: "linear-gradient(180deg, #7A5536 0%, #4A2F1C 100%)",
        }}
      />

      {/* GROUND SHADOW */}
      <div
        className="absolute bottom-0 left-1/2 h-2 w-[85%] -translate-x-1/2 rounded-full"
        style={{ background: "rgba(0,0,0,0.45)", filter: "blur(4px)" }}
      />

      {/* LIGHTS — constrained to triangle geometry */}
      {lights.map((light) => (
        <span
          key={light.id}
          className="christmas-light absolute h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2"
          style={{
            top: light.top,
            left: light.left,
            backgroundColor: light.color,
            boxShadow: `0 0 7px ${light.color}, 0 0 14px ${light.color}66`,
            animationDelay: light.delay,
            animationDuration: light.duration,
          }}
        />
      ))}
    </div>
  );
}