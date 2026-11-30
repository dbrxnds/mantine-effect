import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Checkbox, type CheckboxOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

// The Checkbox with the controls' options, owning its state as the other demos do.
const CheckboxConfiguratorDemo = Html.component({
  name: "CheckboxConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: true }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Checkbox(h, {
      ...(h.props.input as Partial<CheckboxOptions<typeof Msg.Type>>),
      checked: model.checked,
      onChange: (checked) => Msg.ToggledChecked({ checked })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => CheckboxConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Checkbox } from "mantine-effect"

const view = (h, model) =>
  Checkbox(h, {
    checked: model.checked,
    onChange: (checked) => Msg.ToggledChecked({ checked }){{, props}}
  })
`,
  controls: [
    {
      prop: "labelPosition",
      type: "segmented",
      data: [{ value: "right", label: "Right" }, { value: "left", label: "Left" }],
      initialValue: "right",
      libraryValue: "right"
    },
    { prop: "label", type: "string", initialValue: "I agree to sell my privacy", libraryValue: "" },
    { prop: "description", type: "string", initialValue: "", libraryValue: "" },
    { prop: "error", type: "string", initialValue: "", libraryValue: "" },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    {
      prop: "variant",
      type: "select",
      data: [{ value: "filled", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "light", label: "Light" }],
      initialValue: "filled",
      libraryValue: "filled"
    },
    { prop: "radius", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "size", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "disabled", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "indeterminate", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true }
