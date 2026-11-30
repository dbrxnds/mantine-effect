import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Cascader, type CascaderOption } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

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

// Opens with the dropdown shown, as Mantine's `defaultDropdownOpened`.
const CascaderStylesApiDemo = Html.component({
  name: "CascaderStylesApiDemo",
  props: Schema.Struct({ classNames: Schema.Record(Schema.String, Schema.String) }),
  model: Schema.Struct({
    value: Schema.NullOr(Schema.Array(Schema.String)),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: ["asia", "jp"], opened: true }),
  update: {
    PickedLocation: ($, { value }) => $.evolve({ value }),
    RequestedOpenLocation: ($) => $.evolve({ opened: true }),
    RequestedCloseLocation: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Cascader(h, {
      classNames: h.props.classNames,
      label: "Location",
      placeholder: "Pick location",
      data,
      value: model.value,
      onChange: (value) => Msg.PickedLocation({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
    })
})

export const stylesApi: StylesApiDemo = {
  component: "Cascader",
  render: (h, props) => CascaderStylesApiDemo(h, { props: { classNames: props.classNames ?? {} } }),
  code: `
import { Cascader } from "mantine-effect"
import { data } from "./data"

// The view of a component whose Model owns the value and the dropdown's
// state, as in the usage demo
const view = (h, model) =>
  Cascader(h, {
    label: "Location",
    placeholder: "Pick location"{{, props}},
    data,
    value: model.value,
    onChange: (value) => Msg.PickedLocation({ value }),
    dropdownOpened: model.opened,
    onDropdownOpen: Msg.RequestedOpenLocation(),
    onDropdownClose: Msg.RequestedCloseLocation()
  })
`
}

export const meta = { centered: true, maxWidth: 340 }
