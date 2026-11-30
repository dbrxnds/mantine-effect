import { Kbd } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Kbd(h, props).children("Shift"),
  code: `
import { Kbd } from "mantine-effect"

const view = (h) => Kbd(h, {{props}}).children("Shift")
`,
  controls: [{ type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" }]
}

export const meta = { centered: true }
