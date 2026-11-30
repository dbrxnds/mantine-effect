import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Input, InputClearButton } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String }, ClickedClear: {} })

const ClearableInput = Html.component({
  name: "InputClearButtonDemo",
  props: Schema.Struct({ size: Schema.String }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "clearable" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedValue: ({ value }) => $.evolve({ value }),
      ClickedClear: () => $.evolve({ value: "" })
    }),
  view: (h, model) =>
    Input(h, {
      placeholder: "Clearable input",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      rightSection: model.value !== ""
        ? InputClearButton(h, { size: h.props.size, onPress: Msg.ClickedClear() })
        : undefined,
      rightSectionPointerEvents: "auto",
      size: h.props.size
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ClearableInput(h, { props: { size: String(props.size) } }),
  code: (props) => `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Input, InputClearButton } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String }, ClickedClear: {} })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "clearable" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedValue: ({ value }) => $.evolve({ value }),
      ClickedClear: () => $.evolve({ value: "" })
    }),
  view: (h, model) =>
    Input(h, {
      placeholder: "Clearable input",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      rightSection: model.value !== ""
        ? InputClearButton(h, { size: "${props.size}", onPress: Msg.ClickedClear() })
        : undefined,
      rightSectionPointerEvents: "auto",
      size: "${props.size}"
    })
})
`,
  controls: [{ type: "size", prop: "size", initialValue: "sm", libraryValue: "__" }]
}

export const meta = { centered: true, maxWidth: 340 }
