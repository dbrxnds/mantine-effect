import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Select } from "mantine-effect"

const Field = Schema.Literals(["booleanError", "errorMessage"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  PickedValue: { field: Field, value: Schema.NullOr(Schema.String) },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "SelectErrorDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.NullOr(Schema.String)),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { booleanError: null, errorMessage: null }, opened: null }),
  update: {
    PickedValue: ($, { field, value }) => $.evolve({ values: { ...$.model.values, [field]: value } }),
    RequestedOpen: ($, { field }) => $.evolve({ opened: field }),
    RequestedClose: ($, { field }) => ($.model.opened === field ? $.evolve({ opened: null }) : $.model)
  },
  view: (h, model) => {
    // The part of the Model each Select reads and writes.
    const state = (field: Field) => ({
      key: field,
      value: model.values[field],
      onChange: (value: string | null) => Msg.PickedValue({ field, value }),
      dropdownOpened: model.opened === field,
      onDropdownOpen: Msg.RequestedOpen({ field }),
      onDropdownClose: Msg.RequestedClose({ field })
    })
    return h.div.children(
      Select(h, {
        label: "Boolean error",
        placeholder: "Boolean error",
        error: true,
        data: ["React", "Angular", "Vue", "Svelte"],
        ...state("booleanError")
      }),
      Select(h, {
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
