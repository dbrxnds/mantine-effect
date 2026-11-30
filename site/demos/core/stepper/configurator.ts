import { Stepper } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Stepper(h, {
      ...props,
      active: 1,
      steps: [
        { label: "Step 1", description: "Create an account" },
        { label: "Step 2", description: "Verify email" }
      ]
    }),
  code: `
import { Stepper } from "mantine-effect"

const view = (h) =>
  Stepper(h, {
    active: 1{{, props}},
    steps: [
      { label: "Step 1", description: "Create an account" },
      { label: "Step 2", description: "Verify email" }
    ]
  })
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    { prop: "radius", type: "size", initialValue: "xl", libraryValue: "xl" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" }
  ]
}

export const meta = { centered: true, maxWidth: "100%" }
