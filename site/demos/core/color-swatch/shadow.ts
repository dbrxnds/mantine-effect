import { ColorSwatch } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ColorSwatch(h, { color: "rgba(255, 255, 255, 0.7)", ...props }),
  code: `
import { ColorSwatch } from "mantine-effect"

const view = (h) => ColorSwatch(h, { color: "rgba(255, 255, 255, 0.7)"{{, props}} })
`,
  controls: [{ type: "boolean", prop: "withShadow", initialValue: true, libraryValue: true }]
}

export const meta = { centered: true }
