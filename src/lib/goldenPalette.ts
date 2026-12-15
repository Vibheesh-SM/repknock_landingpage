/**
 * Golden Ratio Color Theory Palette (phi = 1.618034, Golden Angle = 137.508 deg)
 *
 * Proportion Split:
 *   61.8% (phi^-1) — Void & Surface Canvas (242.5 deg Golden-Angle Obsidian)
 *   23.6% (phi^-3) — Typography, Borders & Cool Counterbalance (242.5 deg Steel-Slate / Indigo)
 *   14.6% (phi^-4) — Primary Brand Accent & Warm Harmonics (Anchor: 20 deg Kinetic Orange)
 *
 * Accent Sub-Split (nested Golden Ratio):
 *   61.8% Primary Kinetic Orange (#FF5500, H=20 deg)
 *   23.6% Solar Amber (#FFAA00, H=40 deg = 20 deg + theta_g / phi^4)
 *   14.6% Solar Tint (#FF9661, H=20 deg, L=69.1%)
 */
export const GOLDEN_PALETTE = {
  // 61.8% Dominant Canvas (242.5 deg Obsidian-Indigo)
  void: '#050509',
  voidHex: 0x050509,
  surface: '#0A0B14',
  surfaceHex: 0x0a0b14,
  elevated: '#111322',

  // 23.6% Ink & Cool Counterbalance (242.5 deg Steel-Slate)
  ink: '#F5F6FA',
  inkHex: 0xf5f6fa,
  inkSecondary: '#B4B9D6',
  inkMuted: '#767CA3',
  counterIndigo: '#5E68B8',
  counterIndigoHex: 0x5e68b8,
  counterIndigoSoft: '#8A93D6',
  gridSlateHex: 0x141726,

  // 14.6% Primary Orange & Warm Harmonics (20 deg Anchor)
  orange: '#FF5500',
  orangeHex: 0xff5500,
  orangeDeep: '#D94800',
  orangeTint: '#FF9661',
  amber: '#FFAA00',
  amberHex: 0xffaa00,
  emberHex: 0x2e1105,
  crimson: '#FF3333',

  // Golden Ratio Alpha Steps (phi^-n)
  alpha: {
    phi1: 0.618,
    phi2: 0.382,
    phi3: 0.236,
    phi4: 0.146,
    phi5: 0.09,
    phi6: 0.056,
  },
} as const;
