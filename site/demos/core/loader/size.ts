import { Loader } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Loader(h, props),
  code: `
import { Loader } from "mantine-effect"

const view = (h) => Loader(h, {{props}})
`,
  controls: [
    { type: "number", prop: "size", initialValue: 30, min: 10, max: 50, libraryValue: null }
  ]
}

export const meta = { centered: true, minHeight: 70 }
