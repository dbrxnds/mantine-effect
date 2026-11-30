import { Mark, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Text(h).children("Highlight ", Mark(h, props).children("this chunk"), " of the text"),
  code: `
import { Mark, Text } from "mantine-effect"

const view = (h) => Text(h).children("Highlight ", Mark(h, {{props}}).children("this chunk"), " of the text")
`,
  controls: [{ prop: "color", type: "color", initialValue: "yellow", libraryValue: "yellow" }]
}

export const meta = { centered: true, maxWidth: "100%" }
