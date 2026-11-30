import { Button, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => [
    Text(h, { c: `blue.${props.index}` }).children(`Text with blue.${props.index} color`),
    Button(h, { color: `cyan.${props.index}` }).children("Button")
  ],
  code: (props) => `
import { Button, Text } from "mantine-effect"

const view = (h) => [
  Text(h, { c: "blue.${props.index}" }).children("Text with blue.${props.index} color"),
  Button(h, { color: "cyan.${props.index}" }).children("Button")
]
`,
  controls: [{ type: "number", prop: "index", initialValue: 6, libraryValue: null, min: 0, max: 9 }]
}
