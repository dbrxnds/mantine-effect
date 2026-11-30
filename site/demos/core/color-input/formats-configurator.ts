import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorInput, type ColorFormat } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ChangedColor: { value: Schema.String } })

// The ColorInput in the control's format, owning its value as the other demos do.
const ColorInputFormatsDemo = Html.component({
  name: "ColorInputFormatsDemo",
  props: Schema.Struct({ format: Schema.String }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "#C5D899" }),
  update: { ChangedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorInput(h, {
      maw: 320,
      mx: "auto",
      label: "Choose color format",
      placeholder: h.props.format,
      format: h.props.format as ColorFormat,
      value: model.value,
      onChange: (value) => Msg.ChangedColor({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ColorInputFormatsDemo(h, { props: { format: props.format } }),
  code: (props) => `
import { ColorInput } from "mantine-effect"

const view = (h, model) =>
  ColorInput(h, {
    label: "Choose color format",
    placeholder: "${props.format}",
    format: "${props.format}",
    value: model.value,
    onChange: (value) => Msg.ChangedColor({ value })
  })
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
