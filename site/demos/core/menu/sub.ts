import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Menu, MenuDropdown, MenuItem, MenuSub, MenuSubDropdown, MenuSubItem, MenuTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ChangedSub: { value: Schema.String, opened: Schema.Boolean }
})

export const Demo = Html.component({
  name: "MenuSubDemo",
  // The Model owns the root menu's state and each submenu's.
  model: Schema.Struct({ opened: Schema.Boolean, subs: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, subs: [] }),
  update: {
    ChangedOpened: ($, { opened }) => $.evolve({ opened }),
    ChangedSub: ($, { value, opened }) =>
      $.evolve({ subs: (subs) => (opened ? [...subs, value] : subs.filter((sub) => sub !== value)) })
  },
  view: (h, model) => {
    const sub = (value: string) => ({
      value,
      opened: model.subs.includes(value),
      onChange: (opened: boolean) => Msg.ChangedSub({ value, opened })
    })
    return Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      width: 200,
      position: "bottom-start",
      items: [
        { value: "dashboard", label: "Dashboard" },
        { value: "products", label: "Products" },
        { value: "customers", label: "Customers" },
        { value: "reports", label: "Reports" },
        { value: "orders", label: "Orders" },
        { value: "settings", label: "Settings" }
      ],
      children: (menu) => [
        Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Toggle Menu"),
        MenuDropdown(menu).children(
          MenuItem(menu, { value: "dashboard" }).children("Dashboard"),
          MenuSub(menu, {
            ...sub("products"),
            openDelay: 120,
            closeDelay: 150,
            items: [
              { value: "all", label: "All products" },
              { value: "categories", label: "Categories" },
              { value: "tags", label: "Tags" },
              { value: "attributes", label: "Attributes" },
              { value: "shipping", label: "Shipping classes" }
            ],
            children: (products) => [
              MenuSubItem(products, {}).children("Products"),
              MenuSubDropdown(products).children(
                MenuItem(products, { value: "all" }).children("All products"),
                MenuItem(products, { value: "categories" }).children("Categories"),
                MenuItem(products, { value: "tags" }).children("Tags"),
                MenuItem(products, { value: "attributes" }).children("Attributes"),
                MenuItem(products, { value: "shipping" }).children("Shipping classes")
              )
            ]
          }),
          MenuItem(menu, { value: "customers" }).children("Customers"),
          MenuItem(menu, { value: "reports" }).children("Reports"),
          MenuSub(menu, {
            ...sub("orders"),
            items: [
              { value: "open", label: "Open" },
              { value: "completed", label: "Completed" },
              { value: "cancelled", label: "Cancelled" }
            ],
            children: (orders) => [
              MenuSubItem(orders, {}).children("Orders"),
              MenuSubDropdown(orders).children(
                MenuItem(orders, { value: "open" }).children("Open"),
                MenuItem(orders, { value: "completed" }).children("Completed"),
                MenuItem(orders, { value: "cancelled" }).children("Cancelled")
              )
            ]
          }),
          MenuSub(menu, {
            ...sub("settings"),
            items: [
              { value: "profile", label: "Profile" },
              { value: "security", label: "Security" },
              { value: "notifications", label: "Notifications" }
            ],
            children: (settings) => [
              MenuSubItem(settings, {}).children("Settings"),
              MenuSubDropdown(settings).children(
                MenuItem(settings, { value: "profile" }).children("Profile"),
                MenuItem(settings, { value: "security" }).children("Security"),
                MenuItem(settings, { value: "notifications" }).children("Notifications")
              )
            ]
          })
        )
      ]
    })
  }
})

export const meta = { centered: true, defaultExpanded: false }
