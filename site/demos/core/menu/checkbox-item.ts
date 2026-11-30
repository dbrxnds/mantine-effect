import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Menu, MenuCheckboxItem, MenuDropdown, MenuLabel, MenuTarget } from "mantine-effect"

const Column = Schema.Literals(["name", "email", "role", "lastSeen"])

const Msg = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ToggledColumn: { column: Column, checked: Schema.Boolean }
})

export const Demo = Html.component({
  name: "MenuCheckboxItemDemo",
  model: Schema.Struct({
    opened: Schema.Boolean,
    columns: Schema.Struct({ name: Schema.Boolean, email: Schema.Boolean, role: Schema.Boolean, lastSeen: Schema.Boolean })
  }),
  message: Msg
}).make({
  init: () => ({ opened: false, columns: { name: true, email: true, role: false, lastSeen: false } }),
  update: {
    ChangedOpened: ($, { opened }) => $.evolve({ opened }),
    ToggledColumn: ($, { column, checked }) => $.evolve({ columns: (columns) => ({ ...columns, [column]: checked }) })
  },
  view: (h, model) => {
    const { columns } = model
    const setColumn = (column: typeof Column.Type) => (checked: boolean) => Msg.ToggledColumn({ column, checked })
    return Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      shadow: "md",
      width: 220,
      closeOnItemClick: false,
      // A checkbox item's `checked` lives in its entry.
      items: [
        { value: "name", label: "Name", checked: columns.name },
        { value: "email", label: "Email", checked: columns.email },
        { value: "role", label: "Role", checked: columns.role },
        { value: "lastSeen", label: "Last seen", checked: columns.lastSeen }
      ],
      children: (menu) => [
        Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Columns"),
        MenuDropdown(menu).children(
          MenuLabel(menu).children("Visible columns"),
          MenuCheckboxItem(menu, { value: "name", onChange: setColumn("name") }).children("Name"),
          MenuCheckboxItem(menu, { value: "email", onChange: setColumn("email") }).children("Email"),
          MenuCheckboxItem(menu, { value: "role", onChange: setColumn("role") }).children("Role"),
          MenuCheckboxItem(menu, { value: "lastSeen", onChange: setColumn("lastSeen") }).children("Last seen")
        )
      ]
    })
  }
})

export const meta = { centered: true }
