import { Avatar } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Avatar(h, props),
  code: `
import { Avatar } from "mantine-effect"

const view = (h) => Avatar(h, {{props}})
`,
  controls: [
    {
      prop: "variant",
      type: "select",
      initialValue: "light",
      libraryValue: "light",
      data: ["default", "filled", "light", "outline", "transparent", "white"]
    },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "100%" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "color", type: "color", initialValue: "gray", libraryValue: "gray" },
    { prop: "src", type: "string", initialValue: "", libraryValue: null }
  ]
}

export const meta = { centered: true }
