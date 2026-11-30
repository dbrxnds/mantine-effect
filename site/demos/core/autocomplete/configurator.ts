import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete, type AutocompleteOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

// The Autocomplete with the controls' options, owning its value and dropdown as the other demos do.
const AutocompleteConfiguratorDemo = Html.component({
  name: "AutocompleteConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.String, opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "", opened: false }),
  update: {
    UpdatedValue: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Autocomplete(h, {
      ...(h.props.input as Partial<AutocompleteOptions<typeof Msg.Type>>),
      placeholder: "Autocomplete placeholder",
      data: ["React", "Angular", "Vue", "Svelte"],
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => AutocompleteConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Autocomplete } from "mantine-effect"

// The view of a component whose Model owns the value and the dropdown's
// state, as in the usage demo
const view = (h, model) =>
  Autocomplete(h, {
    placeholder: "Autocomplete placeholder",
    data: ["React", "Angular", "Vue", "Svelte"]{{, props}},
    value: model.value,
    onChange: (value) => Msg.UpdatedValue({ value }),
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
