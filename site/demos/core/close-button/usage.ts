import { CloseButton } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => CloseButton(h, props),
  code: `
import { CloseButton } from "mantine-effect"

const view = (h) => CloseButton(h, {{props}})
`,
  controls: [
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "variant", type: "segmented", data: ["transparent", "subtle"], libraryValue: "subtle", initialValue: "subtle" }
  ]
}

export const meta = { centered: true }
