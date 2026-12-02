import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Select, type SelectOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({
  PickedValue: { value: Schema.NullOr(Schema.String) }
})

// The Select with the controls' options, owning its value. The dropdown stays open.
const SelectCheckIconDemo = Html.component({
  name: "SelectCheckIconDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "React" }),
  update: {
    PickedValue: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    Select(h, {
      ...(h.props.input as Partial<SelectOptions<typeof Msg.Type>>),
      data: ["React", "Angular", "Svelte", "Vue"],
      pb: 150,
      label: "Control check icon",
      placeholder: "Pick value",
      value: model.value,
      onChange: (value) => Msg.PickedValue({ value }),
      dropdownOpened: true,
      // Always open: drawn in place, so it doesn't hide the docs page from screen readers.
      comboboxProps: { withinPortal: false }
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SelectCheckIconDemo(h, { props: { input: props } }),
  code: `
import { Select } from "mantine-effect"

// The view of a component whose Model owns the value
const view = (h, model) =>
  Select(h, {
    data: ["React", "Angular", "Svelte", "Vue"],
    dropdownOpened: true,
    pb: 150,
    label: "Control check icon",
    placeholder: "Pick value"{{, props}},
    value: model.value,
    onChange: (value) => Msg.PickedValue({ value })
  })
`,
  controls: [
    { type: "boolean", prop: "withCheckIcon", initialValue: true, libraryValue: true },
    { type: "boolean", prop: "withAlignedLabels", initialValue: false, libraryValue: false },
    {
      type: "segmented",
      prop: "checkIconPosition",
      initialValue: "left",
      libraryValue: null,
      data: ["left", "right"]
    }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
