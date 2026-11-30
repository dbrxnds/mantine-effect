import { Space, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => [Text(h).children("First line"), Space(h, props), Text(h).children("Second line")],
  code: `
import { Space, Text } from "mantine-effect"

const view = (h) => [
  Text(h).children("First line"),
  Space(h, {{props}}),
  Text(h).children("Second line")
]
`,
  controls: [{ prop: "h", type: "size", initialValue: "md", libraryValue: "__" }]
}
