import { ColorPicker } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "ColorPicker",
  render: (h, props) =>
    ColorPicker(h, {
      size: "lg",
      format: "rgba",
      swatches: ["#25262b", "#868e96", "#fa5252", "#e64980", "#be4bdb", "#7950f2", "#4c6ef5"],
      ...props
    }),
  code: `
import { ColorPicker } from "mantine-effect"

const view = (h) =>
  ColorPicker(h, {
    size: "lg",
    format: "rgba",
    swatches: ["#25262b", "#868e96", "#fa5252", "#e64980", "#be4bdb", "#7950f2", "#4c6ef5"]{{, props}}
  })
`
}

export const meta = { centered: true }
