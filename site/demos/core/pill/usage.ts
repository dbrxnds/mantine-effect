import { Box, Pill } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Box(h, {
      p: 10,
      display: "flex",
      style: {
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "light-dark(var(--mantine-color-white), var(--mantine-color-dark-5))"
      }
    }).children(Pill(h, props).children("React")),
  code: `
import { Pill } from "mantine-effect"

const view = (h) => Pill(h, {{props}}).children("React")
`,
  controls: [
    { type: "size", prop: "size", initialValue: "md", libraryValue: "md" },
    { type: "boolean", prop: "withRemoveButton", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true }
