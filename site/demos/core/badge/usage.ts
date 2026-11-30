import { Badge } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Badge(h, props).children("Badge"),
  code: `
import { Badge } from "mantine-effect"

const view = (h) => Badge(h, {{props}}).children("Badge")
`,
  controls: [
    {
      prop: "variant",
      type: "select",
      initialValue: "filled",
      libraryValue: "filled",
      data: ["filled", "light", "outline", "dot", "transparent", "default", "white"]
    },
    { type: "color", prop: "color", initialValue: "blue", libraryValue: null },
    { type: "size", prop: "size", initialValue: "md", libraryValue: "md" },
    { type: "size", prop: "radius", initialValue: "xl", libraryValue: "xl" }
  ]
}

export const meta = { centered: true }
