import { Button, Tooltip } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Tooltip(h, { label: "Tooltip", ...props, children: Button(h).children("With tooltip") }),
  code: `
import { Button, Tooltip } from "mantine-effect"

const view = (h) =>
  Tooltip(h, { label: "Tooltip"{{, props}}, children: Button(h).children("With tooltip") })
`,
  controls: [{ prop: "color", type: "color", initialValue: "blue", libraryValue: null }]
}

export const meta = { centered: true }
