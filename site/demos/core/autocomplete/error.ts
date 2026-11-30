import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete } from "mantine-effect"

const Field = Schema.Literals(["booleanError", "errorMessage"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { field: Field, value: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "AutocompleteErrorDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { booleanError: "", errorMessage: "" }, opened: null }),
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
        label: "Boolean error",
        placeholder: "Boolean error",
        error: true,
        data: ["React", "Angular", "Vue", "Svelte"],
        ...state("booleanError")
      }),
      Autocomplete(h, {
        mt: "md",
        label: "With error message",
        placeholder: "With error message",
        error: "Invalid name",
        data: ["React", "Angular", "Vue", "Svelte"],
        ...state("errorMessage")
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
