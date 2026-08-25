// Палитра приложения. Это единственный файл, где должны жить цветовые значения —
// компоненты и экраны берут цвета только отсюда, магические hex-коды в JSX запрещены.
//
// ВАЖНО: при старте нового приложения из шаблона поменяй accent (и, если нужно,
// background/surface) на свои — дизайн не должен повторяться от приложения к приложению,
// даже если тема совпадает.

// ChoreLedger palette — deep muted umber/leather brown accent (#624437),
// hue ~18°, sat ~28%, lightness ~30% — "old ledger leather". See PLAN.md
// section 2.2 and DESIGN_REGISTRY.md for the min-distance search rationale.
export const light = {
  background: "#FAF7F3",
  backgroundAlt: "#F3EDE6",
  surface: "#FFFFFF",
  surfaceAlt: "#EDE3D9",
  border: "#E0D3C4",
  ink: "#2B2119",
  inkMuted: "#7A6A5B",
  inkFaint: "#B0A190",
  onAccent: "#FFFFFF",
  accent: "#624437",
  danger: "#B4463B",
  success: "#3E7A4F",
};

export const dark = {
  background: "#1C1712",
  backgroundAlt: "#221B15",
  surface: "#2A221B",
  surfaceAlt: "#332A21",
  border: "#3E3226",
  ink: "#F1EAE1",
  inkMuted: "#B8A996",
  inkFaint: "#7E7062",
  onAccent: "#FFFFFF",
  accent: "#8A6349",
  danger: "#D2685C",
  success: "#5AA96E",
};

export type Palette = typeof light;
