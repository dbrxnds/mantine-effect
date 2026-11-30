import type { Html } from "@effect/ui/html"
import { Group, Marquee, Text, ThemeIcon } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

// A stand-in for mantine.dev's `MantineLogo` (from `@mantinex/mantine-logo`, a docs package)
const Logo = <Msg>(h: Html.H<Msg>, color: string, height = 16) =>
  Group(h, { gap: height / 4, wrap: "nowrap" }).children(
    ThemeIcon(h, { color, radius: "xl", size: height }).children(
      h.span.style({ fontSize: `${height * 0.6}px`, fontWeight: "700" }).children("M")
    ),
    Text(h, { c: color, fw: 700, fz: height, lh: 1, span: true }).children("Mantine")
  )

const colors = ["blue", "cyan", "teal", "green", "lime", "yellow", "orange", "red"]

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Marquee(h, { ...props, mah: 200, maw: 400 }).children(colors.map((color) => Logo(h, color, 24))),
  code: `
import { Group, Marquee, Text, ThemeIcon } from "mantine-effect"

const Logo = (h, color, height = 16) =>
  Group(h, { gap: height / 4, wrap: "nowrap" }).children(
    ThemeIcon(h, { color, radius: "xl", size: height }).children(
      h.span.style({ fontSize: \`\${height * 0.6}px\`, fontWeight: "700" }).children("M")
    ),
    Text(h, { c: color, fw: 700, fz: height, lh: 1, span: true }).children("Mantine")
  )

const colors = ["blue", "cyan", "teal", "green", "lime", "yellow", "orange", "red"]

const view = (h) =>
  Marquee(h, { mah: 200, maw: 400{{, props}} }).children(
    colors.map((color) => Logo(h, color, 24))
  )
`,
  controls: [
    { prop: "reverse", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "pauseOnHover", type: "boolean", initialValue: false, libraryValue: false },
    {
      prop: "orientation",
      type: "segmented",
      data: ["horizontal", "vertical"],
      initialValue: "horizontal",
      libraryValue: "horizontal"
    },
    { prop: "repeat", type: "number", min: 1, max: 10, initialValue: 4, libraryValue: 4 },
    { prop: "duration", type: "number", min: 5000, max: 100000, step: 1000, initialValue: 40000, libraryValue: 100000 },
    { prop: "gap", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "fadeEdges", type: "boolean", initialValue: true, libraryValue: true }
  ]
}

export const meta = { centered: true, maxWidth: 400 }
