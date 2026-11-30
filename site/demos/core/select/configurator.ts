import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Select, type SelectOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({
  PickedValue: { value: Schema.NullOr(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

// The Select with the controls' options, owning its value and dropdown as the other demos do.
const SelectConfiguratorDemo = Html.component({
  name: "SelectConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: null, opened: false }),
  update: {
    PickedValue: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Select(h, {
      ...(h.props.input as Partial<SelectOptions<typeof Msg.Type>>),
      placeholder: "Select placeholder",
      data: ["React", "Angular", "Vue", "Svelte"],
      value: model.value,
      onChange: (value) => Msg.PickedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SelectConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Select } from "mantine-effect"

// The view of a component whose Model owns the value and the dropdown's
// state, as in the usage demo
const view = (h, model) =>
  Select(h, {
    placeholder: "Select placeholder",
    data: ["React", "Angular", "Vue", "Svelte"]{{, props}},
    value: model.value,
    onChange: (value) => Msg.PickedValue({ value }),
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
