import {
  Menu,
  MenuCheckboxItem,
  MenuDivider,
  MenuDropdown,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTarget
} from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Menu(h, {
      opened: true,
      closeOnItemClick: false,
      width: 240,
      shadow: "md",
      ...props,
      items: [
        { value: "details", label: "View details" },
        { value: "duplicate", label: "Duplicate" },
        { value: "pinned", label: "Pinned", checked: true },
        { value: "archived", label: "Archived", checked: false },
        { value: "newest", label: "Newest first", checked: true },
        { value: "oldest", label: "Oldest first", checked: false }
      ],
      children: (menu) => {
        const order = MenuRadioGroup(menu, { value: "newest" })
        return [
          MenuTarget(menu, h.button.attr("type", "button").children("Toggle menu")),
          MenuDropdown(menu).children(
            MenuItem(menu, { value: "details" }).children("View details"),
            MenuItem(menu, { value: "duplicate" }).children("Duplicate"),
            MenuDivider(menu),
            MenuCheckboxItem(menu, { value: "pinned" }).children("Pinned"),
            MenuCheckboxItem(menu, { value: "archived" }).children("Archived"),
            MenuDivider(menu),
            MenuRadioItem(order, { value: "newest" }).children("Newest first"),
            MenuRadioItem(order, { value: "oldest" }).children("Oldest first")
          )
        ]
      }
    }),
  code: `
import { Menu, MenuCheckboxItem, MenuDivider, MenuDropdown, MenuItem, MenuRadioGroup, MenuRadioItem, MenuTarget } from "mantine-effect"

// In an Html.component: the Model owns \`opened\`, \`pinned\`, \`archived\` and \`order\`.
const view = (h, model) =>
  Menu(h, {
    opened: model.opened,
    onChange: (opened) => Msg.ChangedOpened({ opened }){{, props}},
    items: [
      { value: "details", label: "View details" },
      { value: "duplicate", label: "Duplicate" },
      { value: "pinned", label: "Pinned", checked: model.pinned },
      { value: "archived", label: "Archived", checked: model.archived },
      { value: "newest", label: "Newest first", checked: model.order === "newest" },
      { value: "oldest", label: "Oldest first", checked: model.order === "oldest" }
    ],
    children: (menu) => {
      const order = MenuRadioGroup(menu, { value: model.order, onChange: (order) => Msg.ChangedOrder({ order }) })
      return [
        MenuTarget(menu, h.button.attr("type", "button").children("Toggle menu")),
        MenuDropdown(menu).children(
          MenuItem(menu, { value: "details" }).children("View details"),
          MenuItem(menu, { value: "duplicate" }).children("Duplicate"),
          MenuDivider(menu),
          MenuCheckboxItem(menu, { value: "pinned", onChange: (checked) => Msg.ToggledPinned({ checked }) }).children("Pinned"),
          MenuCheckboxItem(menu, { value: "archived", onChange: (checked) => Msg.ToggledArchived({ checked }) }).children("Archived"),
          MenuDivider(menu),
          MenuRadioItem(order, { value: "newest" }).children("Newest first"),
          MenuRadioItem(order, { value: "oldest" }).children("Oldest first")
        )
      ]
    }
  })
`,
  controls: [
    {
      prop: "alignItemsLabels",
      type: "select",
      initialValue: "with-indicators",
      libraryValue: "with-indicators",
      data: ["with-indicators", "all", "none"]
    }
  ]
}

export const meta = { centered: true }
