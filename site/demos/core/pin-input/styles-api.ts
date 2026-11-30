import { PinInput } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "PinInput",
  render: (h, props) => PinInput(h, props),
  code: `
import { PinInput } from "mantine-effect"

const view = (h) => PinInput(h, {{props}})
`
}

export const meta = { centered: true }
