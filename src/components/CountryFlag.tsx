"use client";

/**
 * Flagi krajów rysowane inline (SVG) — flagi emoji NIE renderują się na
 * Windows (pokazują się litery „IT"/„PL"). Prosty opis deklaratywny:
 *   v3/v2 – pionowe pasy, h3/h2 – poziome pasy, cross – krzyż skandynawski,
 *   plus kilka flag „specjalnych" rysowanych ręcznie.
 * Proporcje 4:3, zaokrąglone rogi, delikatna obwódka.
 */

type Spec =
  | { t: "v3"; c: [string, string, string] }
  | { t: "v2"; c: [string, string] }
  | { t: "h3"; c: [string, string, string] }
  | { t: "h2"; c: [string, string] }
  | { t: "cross"; bg: string; cross: string; inner?: string }
  | { t: "special"; id: string };

const SPECS: Record<string, Spec> = {
  IT: { t: "v3", c: ["#009246", "#ffffff", "#ce2b37"] },
  FR: { t: "v3", c: ["#002395", "#ffffff", "#ed2939"] },
  IE: { t: "v3", c: ["#169b62", "#ffffff", "#ff883e"] },
  BE: { t: "v3", c: ["#000000", "#fdda24", "#ef3340"] },
  RO: { t: "v3", c: ["#002b7f", "#fcd116", "#ce1126"] },
  PL: { t: "h2", c: ["#ffffff", "#dc143c"] },
  UA: { t: "h2", c: ["#005bbb", "#ffd500"] },
  MT: { t: "v2", c: ["#ffffff", "#cf142b"] },
  DE: { t: "h3", c: ["#000000", "#dd0000", "#ffce00"] },
  NL: { t: "h3", c: ["#ae1c28", "#ffffff", "#21468b"] },
  HU: { t: "h3", c: ["#cd2a3e", "#ffffff", "#436f4d"] },
  BG: { t: "h3", c: ["#ffffff", "#00966e", "#d62612"] },
  LT: { t: "h3", c: ["#fdb913", "#006a44", "#c1272d"] },
  EE: { t: "h3", c: ["#0072ce", "#000000", "#ffffff"] },
  LU: { t: "h3", c: ["#ed2939", "#ffffff", "#00a1de"] },
  AT: { t: "h3", c: ["#ed2939", "#ffffff", "#ed2939"] },
  LV: { t: "h3", c: ["#9e3039", "#ffffff", "#9e3039"] },
  ES: { t: "h3", c: ["#aa151b", "#f1bf00", "#aa151b"] },
  HR: { t: "h3", c: ["#ff0000", "#ffffff", "#171796"] },
  SI: { t: "h3", c: ["#ffffff", "#0000ff", "#ff0000"] },
  SK: { t: "h3", c: ["#ffffff", "#0b4ea2", "#ee1c25"] },
  DK: { t: "cross", bg: "#c8102e", cross: "#ffffff" },
  SE: { t: "cross", bg: "#006aa7", cross: "#fecc00" },
  NO: { t: "cross", bg: "#ef2b2d", cross: "#ffffff", inner: "#002868" },
  FI: { t: "cross", bg: "#ffffff", cross: "#003580" },
  IS: { t: "cross", bg: "#02529c", cross: "#ffffff", inner: "#dc1e35" },
  CH: { t: "special", id: "CH" },
  JP: { t: "special", id: "JP" },
  GB: { t: "special", id: "GB" },
  US: { t: "special", id: "US" },
  AU: { t: "special", id: "AU" },
  PT: { t: "special", id: "PT" },
  GR: { t: "special", id: "GR" },
  CZ: { t: "special", id: "CZ" },
  BR: { t: "special", id: "BR" },
  CA: { t: "special", id: "CA" },
};

const W = 32;
const H = 24;

function UnionJack({ scale = 1, x = 0, y = 0 }: { scale?: number; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect width={W} height={H} fill="#012169" />
      <path d="M0,0 L32,24 M32,0 L0,24" stroke="#fff" strokeWidth="5" />
      <path d="M0,0 L32,24 M32,0 L0,24" stroke="#c8102e" strokeWidth="2" />
      <path d="M16,0 V24 M0,12 H32" stroke="#fff" strokeWidth="8" />
      <path d="M16,0 V24 M0,12 H32" stroke="#c8102e" strokeWidth="4.5" />
    </g>
  );
}

function Special({ id }: { id: string }) {
  switch (id) {
    case "CH":
      return (
        <>
          <rect width={W} height={H} fill="#d52b1e" />
          <path d="M16,5 V19 M9,12 H23" stroke="#fff" strokeWidth="4.5" />
        </>
      );
    case "JP":
      return (
        <>
          <rect width={W} height={H} fill="#fff" />
          <circle cx="16" cy="12" r="6.5" fill="#bc002d" />
        </>
      );
    case "GB":
      return <UnionJack />;
    case "US":
      return (
        <>
          <rect width={W} height={H} fill="#fff" />
          {[0, 2, 4, 6, 8, 10].map((i) => (
            <rect key={i} y={i * (H / 13)} width={W} height={H / 13} fill="#b31942" />
          ))}
          {[12].map((i) => (
            <rect key={i} y={i * (H / 13)} width={W} height={H / 13} fill="#b31942" />
          ))}
          <rect width="14" height={H / 13 * 7} fill="#0a3161" />
        </>
      );
    case "AU":
      return (
        <>
          <rect width={W} height={H} fill="#012169" />
          <UnionJack scale={0.5} />
          <circle cx="24" cy="17" r="1.6" fill="#fff" />
          <circle cx="21" cy="9" r="1.1" fill="#fff" />
          <circle cx="26" cy="6" r="1" fill="#fff" />
          <circle cx="28" cy="13" r="1" fill="#fff" />
          <circle cx="8" cy="20" r="1.4" fill="#fff" />
        </>
      );
    case "PT":
      return (
        <>
          <rect width={W} height={H} fill="#da291c" />
          <rect width="13" height={H} fill="#046a38" />
          <circle cx="13" cy="12" r="4.2" fill="#ffe900" stroke="#046a38" strokeWidth="0.8" />
        </>
      );
    case "GR":
      return (
        <>
          <rect width={W} height={H} fill="#fff" />
          {[0, 2, 4, 6, 8].map((i) => (
            <rect key={i} y={i * (H / 9)} width={W} height={H / 9} fill="#0d5eaf" />
          ))}
          <rect width={H / 9 * 5} height={H / 9 * 5} fill="#0d5eaf" />
          <path d="M6.7,0 V13.3 M0,6.7 H13.3" stroke="#fff" strokeWidth="2.6" />
        </>
      );
    case "CZ":
      return (
        <>
          <rect width={W} height={H / 2} fill="#fff" />
          <rect y={H / 2} width={W} height={H / 2} fill="#d7141a" />
          <path d="M0,0 L16,12 L0,24 Z" fill="#11457e" />
        </>
      );
    case "BR":
      return (
        <>
          <rect width={W} height={H} fill="#009b3a" />
          <path d="M16,3 L29,12 L16,21 L3,12 Z" fill="#fedf00" />
          <circle cx="16" cy="12" r="4.4" fill="#002776" />
        </>
      );
    case "CA":
      return (
        <>
          <rect width={W} height={H} fill="#fff" />
          <rect width="8" height={H} fill="#d80621" />
          <rect x="24" width="8" height={H} fill="#d80621" />
          <path d="M16,5 l1.6,3.4 3.1,-1.1 -1.2,3.3 2.6,1.4 -2.4,1.9 0.6,2.4 -3.3,-0.7 -0.2,3.4 -1,0 -0.2,-3.4 -3.3,0.7 0.6,-2.4 -2.4,-1.9 2.6,-1.4 -1.2,-3.3 3.1,1.1 Z" fill="#d80621" />
        </>
      );
    default:
      return <rect width={W} height={H} fill="#9b9187" />;
  }
}

export default function CountryFlag({ iso, className = "" }: { iso: string; className?: string }) {
  const spec = SPECS[iso];
  const body = (() => {
    if (!spec) return <rect width={W} height={H} fill="#9b9187" />;
    switch (spec.t) {
      case "v3":
        return (
          <>
            <rect width={W} height={H} fill={spec.c[1]} />
            <rect width={W / 3} height={H} fill={spec.c[0]} />
            <rect x={(W / 3) * 2} width={W / 3} height={H} fill={spec.c[2]} />
          </>
        );
      case "v2":
        return (
          <>
            <rect width={W} height={H} fill={spec.c[0]} />
            <rect x={W / 2} width={W / 2} height={H} fill={spec.c[1]} />
          </>
        );
      case "h3":
        return (
          <>
            <rect width={W} height={H / 3} fill={spec.c[0]} />
            <rect y={H / 3} width={W} height={H / 3} fill={spec.c[1]} />
            <rect y={(H / 3) * 2} width={W} height={H / 3} fill={spec.c[2]} />
          </>
        );
      case "h2":
        return (
          <>
            <rect width={W} height={H / 2} fill={spec.c[0]} />
            <rect y={H / 2} width={W} height={H / 2} fill={spec.c[1]} />
          </>
        );
      case "cross":
        return (
          <>
            <rect width={W} height={H} fill={spec.bg} />
            <path d="M12,0 V24 M0,12 H32" stroke={spec.cross} strokeWidth="6" />
            {spec.inner && <path d="M12,0 V24 M0,12 H32" stroke={spec.inner} strokeWidth="2.6" />}
          </>
        );
      case "special":
        return <Special id={spec.id} />;
    }
  })();

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" role="img">
      <g>{body}</g>
      <rect x="0.4" y="0.4" width={W - 0.8} height={H - 0.8} fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="0.8" rx="2" />
    </svg>
  );
}
