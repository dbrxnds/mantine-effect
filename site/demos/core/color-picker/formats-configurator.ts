import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type ColorFormat, ColorPicker, Stack, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

// The ColorPicker in the control's format, owning its value as Mantine's demo does.
const ColorPickerFormatsDemo = Html.component({
  name: "ColorPickerFormatsDemo",
  props: Schema.Struct({ format: Schema.String }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "#C5D899" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Stack(h, { align: "center" }).children(
      ColorPicker(h, {
        value: model.value,
        onChange: (value) => Msg.PickedColor({ value }),
        format: h.props.format as ColorFormat
      }),
      Text(h).children(model.value)
    )
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ColorPickerFormatsDemo(h, { props: { format: props.format } }),
  code: `
import { ColorPicker } from "mantine-effect"

const view = (h, model) =>
  ColorPicker(h, { value: model.value, onChange: (value) => Msg.PickedColor({ value }){{, props}} })
`,
  controls: [
    {
      prop: "format",
      type: "select",
      initialValue: "hex",
      libraryValue: "hex",
      data: [
        { value: "hex", label: "HEX" },
        { value: "hexa", label: "HEXA" },
        { value: "rgb", label: "RGB" },
        { value: "rgba", label: "RGBA" },
        { value: "hsl", label: "HSL" },
        { value: "hsla", label: "HSLA" }
      ]
    }
  ]
}
