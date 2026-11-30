import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Menu, MenuCheckboxItem, MenuDropdown, MenuLabel, MenuTarget } from "mantine-effect"
import { CheckBoldIcon } from "#icons"

const Filter = Schema.Literals(["open", "drafts", "archived"])

const Msg = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ToggledFilter: { filter: Filter, checked: Schema.Boolean }
})

export const Demo = Html.component({
  name: "MenuCheckIconDemo",
  model: Schema.Struct({
    opened: Schema.Boolean,
    filters: Schema.Struct({ open: Schema.Boolean, drafts: Schema.Boolean, archived: Schema.Boolean })
  }),
  message: Msg
}).make({
  init: () => ({ opened: false, filters: { open: true, drafts: false, archived: false } }),
  update: {
    ChangedOpened: ($, { opened }) => $.evolve({ opened }),
    ToggledFilter: ($, { filter, checked }) => $.evolve({ filters: (filters) => ({ ...filters, [filter]: checked }) })
  },
  view: (h, model) => {
    const { filters } = model
    const setFilter = (filter: typeof Filter.Type) => (checked: boolean) => Msg.ToggledFilter({ filter, checked })
    return Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      shadow: "md",
      width: 220,
      closeOnItemClick: false,
      checkIcon: CheckBoldIcon(h, { size: 12 }),
      items: [
        { value: "open", label: "Open", checked: filters.open },
        { value: "drafts", label: "Drafts", checked: filters.drafts },
        { value: "archived", label: "Archived", checked: filters.archived }
      ],
      children: (menu) => [
        Button(h, { renderRoot: (root) => MenuTarget(menu, root) }).children("Filters"),
        MenuDropdown(menu).children(
          MenuLabel(menu).children("Filters"),
          MenuCheckboxItem(menu, { value: "open", onChange: setFilter("open") }).children("Open"),
          MenuCheckboxItem(menu, { value: "drafts", onChange: setFilter("drafts") }).children("Drafts"),
          MenuCheckboxItem(menu, { value: "archived", onChange: setFilter("archived"), checkIcon: "✦" }).children(
            "Archived"
          )
        )
      ]
    })
  }
})

export const meta = { centered: true }
