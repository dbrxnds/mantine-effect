import { Progress } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Progress(h, { value: 50, ...props }),
  code: `
import { Progress } from "mantine-effect"

const view = (h) => Progress(h, {{props}})
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "value", type: "number", initialValue: 50, max: 100, min: 0, step: 10, libraryValue: null },
    { prop: "striped", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "animated", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true, maxWidth: 400 }
