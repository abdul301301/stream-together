import type { CSSProperties } from "react";

const MEMBER_PALETTE = [
  { light: "#be123c", dark: "#fb7185" }, // rose
  { light: "#c2410c", dark: "#fb923c" }, // orange
  { light: "#a16207", dark: "#facc15" }, // amber
  { light: "#4d7c0f", dark: "#a3e635" }, // lime
  { light: "#047857", dark: "#34d399" }, // emerald
  { light: "#0f766e", dark: "#2dd4bf" }, // teal
  { light: "#0e7490", dark: "#22d3ee" }, // cyan
  { light: "#0369a1", dark: "#38bdf8" }, // sky
  { light: "#1d4ed8", dark: "#60a5fa" }, // blue
  { light: "#4338ca", dark: "#818cf8" }, // indigo
  { light: "#6d28d9", dark: "#a78bfa" }, // violet
  { light: "#7e22ce", dark: "#c084fc" }, // purple
  { light: "#a21caf", dark: "#e879f9" }, // fuchsia
  { light: "#be185d", dark: "#f472b6" }, // pink
  { light: "#b91c1c", dark: "#f87171" }, // red
  { light: "#0f5f73", dark: "#5eead4" }, // mist
];

const hashId = (value: any) => {
  const text = String(value ?? "");
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  }
  return hash;
};

export const getMemberColor = (userId: any, index: number | null = null) => {
  const paletteIndex =
    index !== null && index >= 0
      ? index % MEMBER_PALETTE.length
      : hashId(userId) % MEMBER_PALETTE.length;
  return { ...MEMBER_PALETTE[paletteIndex] };
};

export const getChannelMemberColor = (
  members: any,
  channelId: any,
  userId: any
) => {
  const ids = Object.values<any>(members || {})
    .filter((member) => Number(member.channel_id) === Number(channelId))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((member) => member.user_id);
  const index = ids.findIndex((id) => id === userId);
  return getMemberColor(userId, index >= 0 ? index : null);
};

export const memberColorStyle = (color: any) =>
  ({
    "--member-color-light": color?.light || "#2563eb",
    "--member-color-dark": color?.dark || "#60a5fa",
  } as CSSProperties);

export const ROLE_BADGE_CLASSES: Record<string, string> = {
  creator:
    "border-amber-500/50 bg-amber-400/15 text-amber-700 dark:text-amber-300",
  admin: "border-sky-500/50 bg-sky-400/15 text-sky-700 dark:text-sky-300",
  member:
    "border-neutral-400/50 bg-neutral-500/10 text-neutral-600 dark:text-neutral-300",
};
