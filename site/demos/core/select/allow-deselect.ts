import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Select } from "mantine-effect"

const Field = Schema.Literals(["notDeselectable", "deselectable"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  PickedValue: { field: Field, value: Schema.NullOr(Schema.String) },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "SelectAllowDeselectDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.NullOr(Schema.String)),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { notDeselectable: "React", deselectable: "React" }, opened: null }),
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
        label: "Option can NOT be deselected",
        placeholder: "Pick value",
        data: ["React", "Angular", "Vue", "Svelte"],
        allowDeselect: false,
        ...state("notDeselectable")
      }),
      Select(h, {
        label: "Option can be deselected",
        description: "This is default behavior, click 'React' in the dropdown",
        placeholder: "Pick value",
        data: ["React", "Angular", "Vue", "Svelte"],
        allowDeselect: true,
        mt: "md",
        ...state("deselectable")
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
