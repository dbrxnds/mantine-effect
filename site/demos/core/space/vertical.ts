import { Space, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    h.div.style({ display: "flex" }).children(
      Text(h).children("First part"),
      Space(h, props),
      Text(h).children("Second part")
    ),
  code: `
import { Space, Text } from "mantine-effect"

const view = (h) =>
  h.div.style({ display: "flex" }).children(
    Text(h).children("First part"),
    Space(h, {{props}}),
    Text(h).children("Second part")
  )
`,
  controls: [{ prop: "w", type: "size", initialValue: "md", libraryValue: "__" }]
}
