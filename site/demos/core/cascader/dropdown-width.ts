import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Cascader, type CascaderOption } from "mantine-effect"

const data: ReadonlyArray<CascaderOption> = [
  {
    value: "asia",
    label: "Asia",
    children: [
      {
        value: "jp",
        label: "Japan",
        children: [
          { value: "tokyo", label: "Tokyo" },
          { value: "osaka", label: "Osaka" },
          { value: "kyoto", label: "Kyoto" }
        ]
      },
      {
        value: "kr",
        label: "South Korea",
        children: [
          { value: "seoul", label: "Seoul" },
          { value: "busan", label: "Busan" }
        ]
      }
    ]
  },
  {
    value: "europe",
    label: "Europe",
    children: [
      {
        value: "fr",
        label: "France",
        children: [
          { value: "paris", label: "Paris" },
          { value: "lyon", label: "Lyon" }
        ]
      },
      {
        value: "de",
        label: "Germany",
        children: [
          { value: "berlin", label: "Berlin" },
          { value: "munich", label: "Munich" }
        ]
      }
    ]
  },
  {
    value: "north-america",
    label: "North America",
    children: [
      {
        value: "us",
        label: "United States",
        children: [
          { value: "new-york", label: "New York" },
          { value: "san-francisco", label: "San Francisco" }
        ]
      },
      {
        value: "ca",
        label: "Canada",
        children: [
          { value: "toronto", label: "Toronto" },
          { value: "vancouver", label: "Vancouver" }
        ]
      }
    ]
  }
]

const Msg = UiSchema.TaggedEnum({
  PickedLocation: { value: Schema.NullOr(Schema.Array(Schema.String)) },
  RequestedOpenLocation: {},
  RequestedCloseLocation: {}
})

export const Demo = Html.component({
  name: "CascaderDropdownWidthDemo",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.Array(Schema.String)),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: null, opened: false }),
  update: {
    PickedLocation: ($, { value }) => $.evolve({ value }),
    RequestedOpenLocation: ($) => $.evolve({ opened: true }),
    RequestedCloseLocation: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Cascader(h, {
      withColumns: false,
      label: "Location",
      placeholder: "Pick location",
      comboboxProps: { width: 220, position: "bottom-start" },
      data,
      value: model.value,
      onChange: (value) => Msg.PickedLocation({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
    })
})

export const meta = { maxWidth: 340, centered: true }
