import { Switch } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Switch",
  render: (h, props) =>
    Switch(h, { ...props, label: "Switch component", description: "Switch description", error: "Switch error" }),
  code: `
import { Switch } from "mantine-effect"

const view = (h) =>
  Switch(h, {
    label: "Switch component",
    description: "Switch description",
    error: "Switch error"{{, props}}
  })
`
}

export const meta = { centered: true }
