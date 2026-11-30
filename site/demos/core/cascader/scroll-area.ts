import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Cascader, type CascaderOption } from "mantine-effect"

const cities = Array.from({ length: 30 }, (_, index) => ({
  value: `city-${index + 1}`,
  label: `City ${index + 1}`
}))

const data: ReadonlyArray<CascaderOption> = [
  { value: "asia", label: "Asia", children: [{ value: "jp", label: "Japan", children: cities }] },
  {
    value: "europe",
    label: "Europe",
    children: [{ value: "fr", label: "France", children: cities }]
  }
]

const Msg = UiSchema.TaggedEnum({
  PickedLocation: { value: Schema.NullOr(Schema.Array(Schema.String)) },
  RequestedOpenLocation: {},
  RequestedCloseLocation: {}
})

export const Demo = Html.component({
  name: "CascaderScrollAreaDemo",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.Array(Schema.String)),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: ["asia", "jp"], opened: false }),
  update: {
    PickedLocation: ($, { value }) => $.evolve({ value }),
    RequestedOpenLocation: ($) => $.evolve({ opened: true }),
    RequestedCloseLocation: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Cascader(h, {
      label: "Location",
      placeholder: "Pick location",
      maxDropdownHeight: 180,
      data,
      value: model.value,
      onChange: (value) => Msg.PickedLocation({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
    })
})

export const meta = { maxWidth: 340, centered: true }
