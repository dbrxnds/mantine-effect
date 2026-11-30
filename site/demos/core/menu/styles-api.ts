import { Button, Menu, MenuDivider, MenuDropdown, MenuItem, MenuLabel, MenuTarget, Text } from "mantine-effect"
import {
  ArrowsLeftRightIcon,
  ChatCircleIcon,
  GearSixIcon,
  ImageIcon,
  MagnifyingGlassIcon,
  TrashIcon
} from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Menu",
  render: (h, props) =>
    Menu(h, {
      ...props,
      opened: true,
      withArrow: true,
      position: "left",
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
    }),
  code: `
import { Menu } from "mantine-effect"

const view = (h, model) =>
  Menu(h, {
    opened: model.opened,
    onChange: (opened) => Msg.ChangedOpened({ opened }),
    withArrow: true,
    position: "left"{{, props}},
    items: [/* … */],
    children: (menu) => [/* Menu items */]
  })
`
}

export const meta = { centered: true }
