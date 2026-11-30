import { UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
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
  ChangedLocationSearch: { search: Schema.String },
  RequestedOpenLocation: {},
  RequestedCloseLocation: {},
  ChangedScreenWidth: { wide: Schema.Boolean }
})

export const Demo = Html.component({
  name: "CascaderSearchableDemo",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.Array(Schema.String)),
    search: Schema.String,
    opened: Schema.Boolean,
    withColumns: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: null, search: "", opened: false, withColumns: true }),
  update: {
    PickedLocation: ($, { value }) => $.evolve({ value }),
    ChangedLocationSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpenLocation: ($) => $.evolve({ opened: true }),
    RequestedCloseLocation: ($) => $.evolve({ opened: false }),
    ChangedScreenWidth: ($, { wide }) => $.evolve({ withColumns: wide })
  },
  // Mantine's useMatches({ base: false, sm: true }): columns from the `sm` breakpoint up.
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(min-width: 48em)", (wide) => Msg.ChangedScreenWidth({ wide }))
  ],
  view: (h, model) =>
    Cascader(h, {
      withColumns: model.withColumns,
      label: "Location",
      placeholder: "Search location",
      searchable: true,
      nothingFoundMessage: "Nothing found...",
      data,
      value: model.value,
      onChange: (value) => Msg.PickedLocation({ value }),
      searchValue: model.search,
      onSearchChange: (search) => Msg.ChangedLocationSearch({ search }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
    })
})

export const meta = { maxWidth: 340, centered: true }
