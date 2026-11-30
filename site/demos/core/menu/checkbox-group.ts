import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Menu, MenuCheckboxGroup, MenuCheckboxItem, MenuDropdown, MenuLabel, MenuTarget } from "mantine-effect"

const columns = [
  { value: "name", label: "Name" },
  { value: "email", label: "Email" },
  { value: "role", label: "Role" },
  { value: "lastSeen", label: "Last seen" }
]

const Msg = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ChangedColumns: { columns: Schema.Array(Schema.String) }
})

export const Demo = Html.component({
  name: "MenuCheckboxGroupDemo",
  model: Schema.Struct({ opened: Schema.Boolean, columns: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, columns: ["name", "email"] }),
  update: {
    ChangedOpened: ($, { opened }) => $.evolve({ opened }),
    ChangedColumns: ($, { columns }) => $.evolve({ columns })
  },
  view: (h, model) =>
    Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      shadow: "md",
      width: 220,
      closeOnItemClick: false,
      items: columns.map((column) => ({ ...column, checked: model.columns.includes(column.value) })),
      children: (menu) => {
        const group = MenuCheckboxGroup(menu, {
          value: model.columns,
          onChange: (columns) => Msg.ChangedColumns({ columns })
        })
        return [
          Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Columns"),
          MenuDropdown(menu).children(
            MenuLabel(menu).children("Visible columns"),
            MenuCheckboxItem(group, { value: "name" }).children("Name"),
            MenuCheckboxItem(group, { value: "email" }).children("Email"),
            MenuCheckboxItem(group, { value: "role" }).children("Role"),
            MenuCheckboxItem(group, { value: "lastSeen" }).children("Last seen")
          )
        ]
      }
    })
})

export const meta = { centered: true }
