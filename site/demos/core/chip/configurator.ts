import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Chip, type ChipOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

// The Chip with the controls' options, owning its state as the other demos do.
const ChipConfiguratorDemo = Html.component({
  name: "ChipConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: true }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Chip(h, {
      ...(h.props.input as Partial<ChipOptions<typeof Msg.Type>>),
      checked: model.checked,
      onChange: (checked) => Msg.ToggledChecked({ checked })
    }).children("Awesome chip")
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ChipConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Chip } from "mantine-effect"

const view = (h, model) =>
  Chip(h, {
    checked: model.checked,
    onChange: (checked) => Msg.ToggledChecked({ checked }){{, props}}
  }).children("Awesome chip")
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    {
      prop: "variant",
      type: "segmented",
      data: [{ value: "filled", label: "Filled" }, { value: "outline", label: "Outline" }, { value: "light", label: "Light" }],
      initialValue: "filled",
      libraryValue: "filled"
    },
    { prop: "size", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "radius", type: "size", initialValue: "xl", libraryValue: "xl" }
  ]
}

export const meta = { centered: true }
