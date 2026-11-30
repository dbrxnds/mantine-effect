import type { Html } from "@effect/ui/html"
import { Group, Marquee, Text, ThemeIcon } from "mantine-effect"

// A stand-in for mantine.dev's `MantineLogo` (from `@mantinex/mantine-logo`, a docs package)
const Logo = <Msg>(h: Html.H<Msg>, color: string, height = 16) =>
  Group(h, { gap: height / 4, wrap: "nowrap" }).children(
    ThemeIcon(h, { color, radius: "xl", size: height }).children(
      h.span.style({ fontSize: `${height * 0.6}px`, fontWeight: "700" }).children("M")
    ),
    Text(h, { c: color, fw: 700, fz: height, lh: 1, span: true }).children("Mantine")
  )

export const view = <Msg>(h: Html.H<Msg>) =>
  Marquee(h, { pauseOnHover: true }).children(
    ["blue", "cyan", "teal", "green", "lime", "yellow", "orange", "red"].map((color) => Logo(h, color))
  )

export const meta = { centered: true, maxWidth: "100%" }
