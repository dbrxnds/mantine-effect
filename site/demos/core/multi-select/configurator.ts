import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MultiSelect, type MultiSelectOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

// The MultiSelect with the controls' options, owning its value and dropdown as the other demos do.
const MultiSelectConfiguratorDemo = Html.component({
  name: "MultiSelectConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.Array(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: [], opened: false }),
  update: {
    PickedValues: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    MultiSelect(h, {
      ...(h.props.input as Partial<MultiSelectOptions<typeof Msg.Type>>),
      placeholder: "MultiSelect placeholder",
      data: ["React", "Angular", "Vue", "Svelte"],
      value: model.value,
      onChange: (value) => Msg.PickedValues({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => MultiSelectConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { MultiSelect } from "mantine-effect"

// The view of a component whose Model owns the value and the dropdown's
// state, as in the usage demo
const view = (h, model) =>
  MultiSelect(h, {
    placeholder: "MultiSelect placeholder",
    data: ["React", "Angular", "Vue", "Svelte"]{{, props}},
    value: model.value,
    onChange: (value) => Msg.PickedValues({ value }),
    dropdownOpened: model.opened,
    onDropdownOpen: Msg.RequestedOpen(),
    onDropdownClose: Msg.RequestedClose()
  })
`,
  controls: [
    {
      type: "segmented",
      prop: "variant",
      data: ["default", "filled", "unstyled"],
      initialValue: "default",
      libraryValue: "default"
    },
    { type: "size", prop: "size", initialValue: "sm", libraryValue: "sm" },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: "md" },
    { type: "string", prop: "label", initialValue: "Input label", libraryValue: "" },
    { type: "boolean", prop: "withAsterisk", initialValue: false, libraryValue: false },
    { type: "string", prop: "description", initialValue: "Input description", libraryValue: "" },
    { type: "string", prop: "error", initialValue: "", libraryValue: "" }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
