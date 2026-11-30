import { UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { Cascader, type CascaderOption, type CascaderOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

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
  RequestedCloseLocation: {},
  ChangedScreenWidth: { wide: Schema.Boolean }
})

// The Cascader with the controls' options, owning its value and dropdown as the other demos do.
const CascaderConfiguratorDemo = Html.component({
  name: "CascaderConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({
    value: Schema.NullOr(Schema.Array(Schema.String)),
    opened: Schema.Boolean,
    withColumns: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: null, opened: false, withColumns: true }),
  update: {
    PickedLocation: ($, { value }) => $.evolve({ value }),
    RequestedOpenLocation: ($) => $.evolve({ opened: true }),
    RequestedCloseLocation: ($) => $.evolve({ opened: false }),
    ChangedScreenWidth: ($, { wide }) => $.evolve({ withColumns: wide })
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(min-width: 48em)", (wide) => Msg.ChangedScreenWidth({ wide }))
  ],
  view: (h, model) =>
    Cascader(h, {
      ...(h.props.input as Partial<CascaderOptions<typeof Msg.Type>>),
      withColumns: model.withColumns,
      placeholder: "Pick location",
      data,
      value: model.value,
      onChange: (value) => Msg.PickedLocation({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => CascaderConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Cascader } from "mantine-effect"
import { data } from "./data"

// The view of a component whose Model owns the value, the dropdown's state
// and withColumns, as in the usage demo
const view = (h, model) =>
  Cascader(h, {
    withColumns: model.withColumns{{, props}},
    placeholder: "Pick location",
    data,
    value: model.value,
    onChange: (value) => Msg.PickedLocation({ value }),
    dropdownOpened: model.opened,
    onDropdownOpen: Msg.RequestedOpenLocation(),
    onDropdownClose: Msg.RequestedCloseLocation()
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
