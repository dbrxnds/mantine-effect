import { Button } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Button(h, props).children("Button"),
  code: `
import { Button } from "mantine-effect"

const view = (h) => Button(h, {{props}}).children("Button")
`,
  controls: [
    {
      prop: "variant",
      type: "select",
      initialValue: "filled",
      libraryValue: "filled",
      data: ["default", "filled", "light", "outline", "subtle", "transparent", "white"]
    },
    { type: "color", prop: "color", initialValue: "blue", libraryValue: "blue" },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" }
  ]
}

export const meta = { centered: true }
