import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorInput, type ColorInputOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ChangedColor: { value: Schema.String } })

// The ColorInput with the controls' options, owning its value as the other demos do.
const ColorInputUsageDemo = Html.component({
  name: "ColorInputUsageDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { ChangedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorInput(h, {
      ...(h.props.input as Partial<ColorInputOptions<typeof Msg.Type>>),
      placeholder: "Input placeholder",
      value: model.value,
      onChange: (value) => Msg.ChangedColor({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ColorInputUsageDemo(h, { props: { input: props } }),
  code: `
import { ColorInput } from "mantine-effect"

const view = (h, model) =>
  ColorInput(h, {
    placeholder: "Input placeholder",
    value: model.value,
    onChange: (value) => Msg.ChangedColor({ value }){{, props}}
  })
`,
  controls: [
    { type: "segmented", prop: "variant", data: ["default", "filled", "unstyled"], initialValue: "default", libraryValue: "default" },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "string", prop: "label", initialValue: "Input label", libraryValue: "" },
    { type: "boolean", prop: "withAsterisk", initialValue: false, libraryValue: false },
    { type: "string", prop: "description", initialValue: "Input description", libraryValue: "" },
    { type: "string", prop: "error", initialValue: "", libraryValue: "" }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
