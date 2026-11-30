import { Highlight } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Highlight(h, { highlight: "", children: "", ...props }),
  code: `
import { Highlight } from "mantine-effect"

const view = (h) => Highlight(h, {{props}})
`,
  controls: [
    { prop: "color", type: "color", initialValue: "yellow", libraryValue: "yellow" },
    { prop: "highlight", type: "string", initialValue: "this", libraryValue: null },
    { prop: "children", type: "string", initialValue: "Highlight This, definitely THIS and also this!", libraryValue: null }
  ]
}

export const meta = { centered: true, maxWidth: "100%" }
