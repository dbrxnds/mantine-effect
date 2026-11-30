import { UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { Badge, Cascader, type CascaderOption, type CascaderOptions, Group } from "mantine-effect"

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

const flags: Record<string, string> = {
  jp: "🇯🇵",
  kr: "🇰🇷",
  fr: "🇫🇷",
  de: "🇩🇪",
  us: "🇺🇸",
  ca: "🇨🇦"
}

const countCities = (option: CascaderOption): number =>
  !option.children || option.children.length === 0
    ? 1
    : option.children.reduce((acc, child) => acc + countCities(child), 0)

const renderCascaderOption = <Msg>(h: Html.H<Msg>): CascaderOptions<Msg>["renderOption"] => (option, level) =>
  Group(h, { gap: "xs", justify: "space-between", wrap: "nowrap", flex: "1" }).children(
    Group(h, { gap: 6, wrap: "nowrap" }).children(
      level === 1 ? h.span(flags[option.value] ?? "") : null,
      h.span(option.label ?? option.value)
    ),
    level === 0 ? Badge(h, { size: "xs", variant: "light", color: "gray" }).children(`${countCities(option)} cities`) : null
  )

const Msg = UiSchema.TaggedEnum({
  PickedLocation: { value: Schema.NullOr(Schema.Array(Schema.String)) },
  RequestedOpenLocation: {},
  RequestedCloseLocation: {},
  ChangedScreenWidth: { wide: Schema.Boolean }
})

export const Demo = Html.component({
  name: "CascaderRenderOptionDemo",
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
  // Mantine's useMatches({ base: false, sm: true }): columns from the `sm` breakpoint up.
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(min-width: 48em)", (wide) => Msg.ChangedScreenWidth({ wide }))
  ],
  view: (h, model) =>
    Cascader(h, {
      withColumns: model.withColumns,
      label: "Location",
      placeholder: "Pick location",
      renderOption: renderCascaderOption(h),
      data,
      value: model.value,
      onChange: (value) => Msg.PickedLocation({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
    })
})

export const meta = { maxWidth: 360, centered: true }
