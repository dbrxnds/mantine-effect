import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Menu, MenuContextMenu, MenuDivider, MenuDropdown, MenuItem, MenuLabel, Paper, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedOpened: { opened: Schema.Boolean } })

export const Demo = Html.component({
  name: "MenuContextMenuDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: { ChangedOpened: ($, { opened }) => $.evolve({ opened }) },
  view: (h, model) =>
    Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      shadow: "md",
      width: 200,
      items: [
        { value: "open", label: "Open" },
        { value: "rename", label: "Rename" },
        { value: "duplicate", label: "Duplicate" },
        { value: "delete", label: "Delete" }
      ],
      children: (menu) => [
        MenuContextMenu(
          menu,
          Paper(h, { withBorder: true, p: "xl", radius: "md", style: { userSelect: "none", textAlign: "center" } }).children(
            Text(h, { fw: 500 }).children("Right-click anywhere inside this area"),
            Text(h, { c: "dimmed", size: "sm", mt: 4 }).children("The menu will open at the cursor position")
          )
        ),
        MenuDropdown(menu).children(
          MenuLabel(menu).children("Actions"),
          MenuItem(menu, { value: "open" }).children("Open"),
          MenuItem(menu, { value: "rename" }).children("Rename"),
          MenuItem(menu, { value: "duplicate" }).children("Duplicate"),
          MenuDivider(menu),
          MenuItem(menu, { value: "delete", color: "red" }).children("Delete")
        )
      ]
    })
})

export const meta = { centered: true }
