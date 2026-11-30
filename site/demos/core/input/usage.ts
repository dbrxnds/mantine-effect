import { Input } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Input(h, { ...props, placeholder: "Input component" }),
  code: `
import { Input } from "mantine-effect"

const view = (h) => Input(h, { placeholder: "Input component"{{, props}} })
`,
  controls: [
    { type: "segmented", prop: "variant", data: ["default", "filled", "unstyled"], initialValue: "default", libraryValue: "default" },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "boolean", prop: "disabled", initialValue: false, libraryValue: false },
    { type: "boolean", prop: "error", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
