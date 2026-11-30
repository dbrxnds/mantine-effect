import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Select } from "mantine-effect"

const data = Array(100)
  .fill(0)
  .map((_, index) => `Option ${index}`)

const Field = Schema.Literals(["scrollArea", "nativeScroll"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  PickedValue: { field: Field, value: Schema.NullOr(Schema.String) },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "SelectScrollAreaDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.NullOr(Schema.String)),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { scrollArea: null, nativeScroll: null }, opened: null }),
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
        label: "With scroll area (default)",
        placeholder: "Pick value",
        data,
        maxDropdownHeight: 200,
        ...state("scrollArea")
      }),
      Select(h, {
        label: "With native scroll",
        placeholder: "Pick value",
        data,
        withScrollArea: false,
        styles: { dropdown: { maxHeight: "200px", overflowY: "auto" } },
        mt: "md",
        ...state("nativeScroll")
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
