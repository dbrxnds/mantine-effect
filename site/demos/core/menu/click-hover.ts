import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Menu, MenuDivider, MenuDropdown, MenuItem, MenuLabel, MenuTarget, Text } from "mantine-effect"
import {
  ArrowsLeftRightIcon,
  ChatCircleIcon,
  GearSixIcon,
  ImageIcon,
  MagnifyingGlassIcon,
  TrashIcon
} from "#icons"

const Msg = UiSchema.TaggedEnum({ ChangedOpened: { opened: Schema.Boolean } })

export const Demo = Html.component({
  name: "MenuClickHoverDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: { ChangedOpened: ($, { opened }) => $.evolve({ opened }) },
  view: (h, model) =>
    Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      trigger: "click-hover",
      openDelay: 100,
      closeDelay: 400,
      // Every item, in order: the kit drives the keyboard and typeahead from it.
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
})

export const meta = { centered: true }
