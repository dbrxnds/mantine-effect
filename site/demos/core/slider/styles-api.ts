import { Slider } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Slider",
  render: (h, props) =>
    Slider(h, {
      marks: [{ value: 20, label: "20%" }, { value: 80, label: "80%" }],
      value: 40,
      labelAlwaysOn: true,
      mb: 40,
      ...props
    }),
  code: `
import { Slider } from "mantine-effect"

const view = (h) =>
  Slider(h, {
    marks: [
      { value: 20, label: "20%" },
      { value: 80, label: "80%" }
    ],
    value: 40,
    labelAlwaysOn: true,
    mb: 40{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 400 }
