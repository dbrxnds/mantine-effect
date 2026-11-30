import { ColorInput } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "ColorInput",
  render: (h, props) =>
    ColorInput(h, {
      label: "Label",
      placeholder: "ColorInput",
      description: "Description",
      error: "Error",
      withAsterisk: true,
      swatches: ["#000", "#fff", "#f00", "#0f0", "#00f"],
      format: "rgba",
      classNames: props.classNames
    }),
  code: `
import { ColorInput } from "mantine-effect"

const view = (h) =>
  ColorInput(h, {
    label: "Label",
    placeholder: "ColorInput",
    description: "Description",
    error: "Error",
    withAsterisk: true,
    swatches: ["#000", "#fff", "#f00", "#0f0", "#00f"],
    format: "rgba"{{, props}}
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
