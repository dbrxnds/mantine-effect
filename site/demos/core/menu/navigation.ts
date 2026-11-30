import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Menu, MenuDivider, MenuDropdown, MenuItem, MenuLabel, MenuTarget, Text } from "mantine-effect"
import {
  ArrowsLeftRightIcon,
  ChatCircleIcon,
  GearSixIcon,
  ImageIcon,
  MagnifyingGlassIcon,
  TrashIcon
} from "#icons"

const Msg = UiSchema.TaggedEnum({ ChangedOpened: { index: Schema.Number, opened: Schema.Boolean } })

export const Demo = Html.component({
  name: "MenuNavigationDemo",
  // The open menu's index, or null.
  model: Schema.Struct({ opened: Schema.NullOr(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ opened: null }),
  update: {
    ChangedOpened: ($, { index, opened }) =>
      $.evolve({ opened: (current) => (opened ? index : current === index ? null : current) })
  },
  view: (h, model) => {
    const menus = [0, 1, 2, 3].map((i) =>
      Menu(h, {
        // Four menus under one parent: each needs a key.
        key: `menu-${i}`,
        opened: model.opened === i,
        onChange: (opened) => Msg.ChangedOpened({ index: i, opened }),
        trigger: "click-hover",
        loop: false,
        items: [
          { value: "settings", label: "Settings" },
          { value: "messages", label: "Messages" },
          { value: "gallery", label: "Gallery" },
          { value: "search", label: "Search" },
          { value: "transfer", label: "Transfer my data" },
          { value: "delete", label: "Delete my account" }
        ],
        children: (menu) => [
          Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Toggle menu"),
          MenuDropdown(menu).children(
            MenuLabel(menu).children("Application"),
            MenuItem(menu, { value: "settings", leftSection: GearSixIcon(h, { size: 14 }) }).children("Settings"),
            MenuItem(menu, { value: "messages", leftSection: ChatCircleIcon(h, { size: 14 }) }).children("Messages"),
            MenuItem(menu, { value: "gallery", leftSection: ImageIcon(h, { size: 14 }) }).children("Gallery"),
            MenuItem(menu, {
              value: "search",
              leftSection: MagnifyingGlassIcon(h, { size: 14 }),
              rightSection: Text(h, { size: "xs", c: "dimmed" }).children("⌘K")
            }).children("Search"),
            MenuDivider(menu),
            MenuLabel(menu).children("Danger zone"),
            MenuItem(menu, { value: "transfer", leftSection: ArrowsLeftRightIcon(h, { size: 14 }) }).children(
              "Transfer my data"
            ),
            MenuItem(menu, { value: "delete", color: "red", leftSection: TrashIcon(h, { size: 14 }) }).children(
              "Delete my account"
            )
          )
        ]
      })
    )
    return Group(h).children(menus)
  }
})

export const meta = { centered: true }
