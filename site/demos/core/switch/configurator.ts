import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Switch, type SwitchOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

// The Switch with the controls' options, owning its state as the other demos do.
const SwitchConfiguratorDemo = Html.component({
  name: "SwitchConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: true }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Switch(h, {
      ...(h.props.input as Partial<SwitchOptions<typeof Msg.Type>>),
      checked: model.checked,
      onChange: (checked) => Msg.ToggledChecked({ checked })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SwitchConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Switch } from "mantine-effect"

const view = (h, model) =>
  Switch(h, {
    checked: model.checked,
    onChange: (checked) => Msg.ToggledChecked({ checked }){{, props}}
  })
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    { prop: "withThumbIndicator", type: "boolean", initialValue: true, libraryValue: true },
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
    { prop: "size", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "radius", type: "size", initialValue: "xl", libraryValue: "xl" },
    { prop: "disabled", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true }
