import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  MenuCheckboxItem,
  MenuDivider,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  Menubar,
  MenubarDropdown,
  MenubarMenu,
  MenubarTarget
} from "mantine-effect"

const densities = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
  { value: "spacious", label: "Spacious" }
]

const Msg = UiSchema.TaggedEnum({
  ChangedOpenIndex: { index: Schema.NullOr(Schema.Number) },
  ToggledSidebar: { checked: Schema.Boolean },
  ToggledStatusBar: { checked: Schema.Boolean },
  ChangedDensity: { density: Schema.String }
})

export const Demo = Html.component({
  name: "MenubarSelectableDemo",
  model: Schema.Struct({
    openIndex: Schema.NullOr(Schema.Number),
    sidebar: Schema.Boolean,
    statusBar: Schema.Boolean,
    density: Schema.String
  }),
  message: Msg
}).make({
  init: () => ({ openIndex: null, sidebar: true, statusBar: false, density: "comfortable" }),
  update: {
    ChangedOpenIndex: ($, { index }) => $.evolve({ openIndex: index }),
    ToggledSidebar: ($, { checked }) => $.evolve({ sidebar: checked }),
    ToggledStatusBar: ($, { checked }) => $.evolve({ statusBar: checked }),
    ChangedDensity: ($, { density }) => $.evolve({ density })
  },
  view: (h, model) =>
    Menubar(h, {
      openIndex: model.openIndex,
      onOpenChange: (index) => Msg.ChangedOpenIndex({ index }),
      children: (menubar) => [
        MenubarMenu(menubar, {
          index: 0,
          width: 220,
          items: [
            { value: "sidebar", label: "Show sidebar", checked: model.sidebar },
            { value: "status-bar", label: "Show status bar", checked: model.statusBar },
            ...densities.map((density) => ({ ...density, checked: model.density === density.value }))
          ],
          children: (menu) => {
            const appearance = MenuRadioGroup(menu, {
              value: model.density,
              onChange: (density) => Msg.ChangedDensity({ density })
            })
            return [
              MenubarTarget(menu, h.button.children("View")),
              MenubarDropdown(menu).children(
                MenuCheckboxItem(menu, { value: "sidebar", onChange: (checked) => Msg.ToggledSidebar({ checked }) })
                  .children("Show sidebar"),
                MenuCheckboxItem(menu, { value: "status-bar", onChange: (checked) => Msg.ToggledStatusBar({ checked }) })
                  .children("Show status bar"),
                MenuDivider(menu),
                MenuLabel(menu).children("Appearance"),
                MenuRadioItem(appearance, { value: "compact" }).children("Compact"),
                MenuRadioItem(appearance, { value: "comfortable" }).children("Comfortable"),
                MenuRadioItem(appearance, { value: "spacious" }).children("Spacious")
              )
            ]
          }
        }),
        MenubarMenu(menubar, {
          index: 1,
          width: 220,
          items: [
            { value: "minimize", label: "Minimize" },
            { value: "zoom", label: "Zoom" },
            { value: "front", label: "Bring all to front" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("Window")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "minimize" }).children("Minimize"),
              MenuItem(menu, { value: "zoom" }).children("Zoom"),
              MenuItem(menu, { value: "front" }).children("Bring all to front")
            )
          ]
        })
      ]
    })
})

export const meta = { centered: true }
