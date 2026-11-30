import { ActionIcon } from "mantine-effect"
import { SlidersHorizontalIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    ActionIcon(h, { ...props, "aria-label": "Settings" }).children(
      SlidersHorizontalIcon(h, { style: "width: 70%; height: 70%" })
    ),
  code: `
import { ActionIcon } from "mantine-effect"
import { SlidersHorizontalIcon } from "#icons"

const view = (h) =>
  ActionIcon(h, { "aria-label": "Settings"{{, props}} }).children(
    SlidersHorizontalIcon(h, { style: "width: 70%; height: 70%" })
  )
`,
  controls: [
    {
      type: "select",
      prop: "variant",
      data: ["default", "filled", "light", "outline", "subtle", "transparent", "white"],
      initialValue: "filled",
      libraryValue: null
    },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" }
  ]
}

export const meta = { centered: true }
