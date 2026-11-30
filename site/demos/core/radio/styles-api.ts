import { Radio } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Radio",
  render: (h, props) =>
    Radio(h, { label: "Radio", description: "Radio description", error: "Radio error", checked: true, ...props }),
  code: `
import { Radio } from "mantine-effect"

const view = (h) =>
  Radio(h, {
    label: "Radio",
    description: "Radio description",
    error: "Radio error",
    checked: true{{, props}}
  })
`
}

export const meta = { centered: true }
