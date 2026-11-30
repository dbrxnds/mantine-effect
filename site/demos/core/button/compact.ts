import { Button, Group } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Group(h, { justify: "center" }).children(
      Button(h, { size: props.size }).children(`Regular ${props.size}`),
      Button(h, { size: `compact-${props.size}` }).children(`Compact ${props.size}`)
    ),
  code: (props) => `
import { Button, Group } from "mantine-effect"

const view = (h) =>
  Group(h, { justify: "center" }).children(
    Button(h, { size: "${props.size}" }).children("Regular ${props.size}"),
    Button(h, { size: "compact-${props.size}" }).children("Compact ${props.size}")
  )
`,
  controls: [{ type: "size", prop: "size", initialValue: "md", libraryValue: null }]
}

export const meta = { centered: true }
