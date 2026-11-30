import { Loader } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Loader(h, props),
  code: `
import { Loader } from "mantine-effect"

const view = (h) => Loader(h, {{props}})
`,
  controls: [
    { type: "color", prop: "color", initialValue: "blue", libraryValue: null },
    { type: "size", prop: "size", initialValue: "md", libraryValue: "md" },
    { type: "segmented", prop: "type", data: ["oval", "bars", "dots"], initialValue: "oval", libraryValue: "oval" }
  ]
}

export const meta = { centered: true }
