import { ThemeIcon } from "mantine-effect"
import { ImageIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    h.div.style({ display: "flex", alignItems: "center", justifyContent: "center" }).children(
      ThemeIcon(h, props).children(ImageIcon(h, { style: "width: 70%; height: 70%" }))
    ),
  code: `
import { ThemeIcon } from "mantine-effect"
import { ImageIcon } from "#icons"

const view = (h) =>
  ThemeIcon(h, {{props}}).children(ImageIcon(h, { style: "width: 70%; height: 70%" }))
`,
  controls: [
    {
      prop: "variant",
      type: "select",
      initialValue: "filled",
      libraryValue: "filled",
      data: ["filled", "light", "outline", "default", "white"]
    },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" }
  ]
}

export const meta = { centered: true }
