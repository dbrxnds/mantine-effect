import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Menu, MenuDropdown, MenuItem, MenuSearch, MenuTarget, Text } from "mantine-effect"

const data = [
  "Dashboard",
  "Customers",
  "Products",
  "Orders",
  "Reports",
  "Settings",
  "Integrations",
  "Billing",
  "Team members",
  "Help center"
]

const Msg = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ChangedQuery: { query: Schema.String }
})

export const Demo = Html.component({
  name: "MenuSearchDemo",
  model: Schema.Struct({ opened: Schema.Boolean, query: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, query: "" }),
  update: {
    ChangedOpened: ($, { opened }) => $.evolve({ opened }),
    ChangedQuery: ($, { query }) => $.evolve({ query })
  },
  view: (h, model) => {
    const items = data.filter((item) => item.toLowerCase().includes(model.query.toLowerCase().trim()))
    return Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      shadow: "md",
      width: 240,
      query: model.query,
      onQueryChange: (query) => Msg.ChangedQuery({ query }),
      items: items.map((item) => ({ value: item, label: item })),
      children: (menu) => [
        Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Toggle menu"),
        MenuDropdown(menu, { withSearch: true }).children(
          MenuSearch(menu, { placeholder: "Search items" }),
          items.length > 0
            ? items.map((item) => MenuItem(menu, { value: item }).children(item))
            : Text(h, { c: "dimmed", size: "sm", ta: "center", py: "xs" }).children("Nothing found")
        )
      ]
    })
  }
})

export const meta = { centered: true }
