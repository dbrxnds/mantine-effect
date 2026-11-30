import type { Html } from "@effect/ui/html"
import { Group, Marquee, Stack, Text, ThemeIcon } from "mantine-effect"

// A stand-in for mantine.dev's `MantineLogo` (from `@mantinex/mantine-logo`, a docs package)
const Logo = <Msg>(h: Html.H<Msg>, color: string, height = 16) =>
  Group(h, { gap: height / 4, wrap: "nowrap" }).children(
    ThemeIcon(h, { color, radius: "xl", size: height }).children(
      h.span.style({ fontSize: `${height * 0.6}px`, fontWeight: "700" }).children("M")
    ),
    Text(h, { c: color, fw: 700, fz: height, lh: 1, span: true }).children("Mantine")
  )

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    h.div.children(
      Text(h, { size: "sm", mb: "xs" }).children("Default fade (5%)"),
      Marquee(h).children(["blue", "cyan", "teal", "green"].map((color) => Logo(h, color)))
    ),
    h.div.children(
      Text(h, { size: "sm", mb: "xs" }).children("Larger fade (15%)"),
      Marquee(h, { fadeEdgeSize: "15%" }).children(["lime", "yellow", "orange", "red"].map((color) => Logo(h, color)))
    ),
    h.div.children(
      Text(h, { size: "sm", mb: "xs" }).children("Custom fade color"),
      Marquee(h, { fadeEdgeColor: "var(--mantine-color-blue-light)" }).children(
        ["violet", "grape", "pink", "red"].map((color) => Logo(h, color))
      )
    ),
    h.div.children(
      Text(h, { size: "sm", mb: "xs" }).children("No fade"),
      Marquee(h, { fadeEdges: false }).children(["blue", "teal", "green", "yellow"].map((color) => Logo(h, color)))
    )
  )
