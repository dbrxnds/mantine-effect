import { Checkbox } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Checkbox",
  render: (h, props) =>
    Checkbox(h, {
      label: "Checkbox",
      description: "Checkbox description",
      error: "Checkbox error",
      checked: true,
      ...props
    }),
  code: `
import { Checkbox } from "mantine-effect"

const view = (h) =>
  Checkbox(h, {
    label: "Checkbox",
    description: "Checkbox description",
    error: "Checkbox error",
    checked: true{{, props}}
  })
`
}

export const meta = { centered: true }
