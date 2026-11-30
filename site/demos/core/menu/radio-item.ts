import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Menu, MenuDropdown, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuTarget } from "mantine-effect"

const orders = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "popular", label: "Most popular" },
  { value: "commented", label: "Most commented" }
]

const Msg = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ChangedSort: { sort: Schema.String }
})

export const Demo = Html.component({
  name: "MenuRadioItemDemo",
  model: Schema.Struct({ opened: Schema.Boolean, sort: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, sort: "newest" }),
  update: {
    ChangedOpened: ($, { opened }) => $.evolve({ opened }),
    ChangedSort: ($, { sort }) => $.evolve({ sort })
  },
  view: (h, model) =>
    Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      shadow: "md",
      width: 220,
      closeOnItemClick: false,
      items: orders.map((order) => ({ ...order, checked: model.sort === order.value })),
      children: (menu) => {
        const group = MenuRadioGroup(menu, { value: model.sort, onChange: (sort) => Msg.ChangedSort({ sort }) })
        return [
          Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Sort by"),
          MenuDropdown(menu).children(
            MenuLabel(menu).children("Order"),
            MenuRadioItem(group, { value: "newest" }).children("Newest first"),
            MenuRadioItem(group, { value: "oldest" }).children("Oldest first"),
            MenuRadioItem(group, { value: "popular" }).children("Most popular"),
            MenuRadioItem(group, { value: "commented" }).children("Most commented")
          )
        ]
      }
    })
})

export const meta = { centered: true }
