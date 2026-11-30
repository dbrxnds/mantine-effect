import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete } from "mantine-effect"

const Field = Schema.Literals(["zero", "ten"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { field: Field, value: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "AutocompleteDropdownPaddingDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { zero: "", ten: "" }, opened: null }),
  update: {
    UpdatedValue: ($, { field, value }) => $.evolve({ values: { ...$.model.values, [field]: value } }),
    RequestedOpen: ($, { field }) => $.evolve({ opened: field }),
    RequestedClose: ($, { field }) => ($.model.opened === field ? $.evolve({ opened: null }) : $.model)
  },
  view: (h, model) => {
    // The part of the Model each Autocomplete reads and writes.
    const state = (field: Field) => ({
      key: field,
      value: model.values[field],
      onChange: (value: string) => Msg.UpdatedValue({ field, value }),
      dropdownOpened: model.opened === field,
      onDropdownOpen: Msg.RequestedOpen({ field }),
      onDropdownClose: Msg.RequestedClose({ field })
    })
    return h.div.children(
      Autocomplete(h, {
        label: "Zero padding",
        placeholder: "Pick value or enter anything",
        data: ["React", "Angular", "Vue", "Svelte"],
        comboboxProps: { dropdownPadding: 0 },
        ...state("zero")
      }),
      Autocomplete(h, {
        mt: "md",
        label: "10px padding",
        placeholder: "Pick value or enter anything",
        data: ["React", "Angular", "Vue", "Svelte"],
        comboboxProps: { dropdownPadding: 10 },
        ...state("ten")
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
