import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  MenuDivider,
  MenuItem,
  MenuSub,
  MenuSubDropdown,
  MenuSubItem,
  Menubar,
  MenubarDropdown,
  MenubarMenu,
  MenubarTarget,
  Text
} from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedOpenIndex: { index: Schema.NullOr(Schema.Number) },
  ChangedRecentOpened: { opened: Schema.Boolean }
})

export const Demo = Html.component({
  name: "MenubarUsageDemo",
  // Which menu is open (or null), and the "Open recent" submenu.
  model: Schema.Struct({ openIndex: Schema.NullOr(Schema.Number), recent: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ openIndex: null, recent: false }),
  update: {
    ChangedOpenIndex: ($, { index }) => $.evolve({ openIndex: index }),
    ChangedRecentOpened: ($, { opened }) => $.evolve({ recent: opened })
  },
  view: (h, model) => {
    const shortcut = (keys: string) => Text(h, { size: "xs", c: "dimmed" }).children(keys)
    return Menubar(h, {
      openIndex: model.openIndex,
      onOpenChange: (index) => Msg.ChangedOpenIndex({ index }),
      children: (menubar) => [
        MenubarMenu(menubar, {
          index: 0,
          width: 220,
          items: [
            { value: "new-file", label: "New file" },
            { value: "new-window", label: "New window" },
            { value: "recent", label: "Open recent" },
            { value: "save", label: "Save" },
            { value: "save-as", label: "Save as…" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("File")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "new-file", rightSection: shortcut("⌘N") }).children("New file"),
              MenuItem(menu, { value: "new-window", rightSection: shortcut("⌘⇧N") }).children("New window"),
              MenuSub(menu, {
                value: "recent",
                opened: model.recent,
                onChange: (opened) => Msg.ChangedRecentOpened({ opened }),
                items: [
                  { value: "alpha", label: "project-alpha" },
                  { value: "beta", label: "project-beta" },
                  { value: "gamma", label: "project-gamma" }
                ],
                children: (sub) => [
                  MenuSubItem(sub, {}).children("Open recent"),
                  MenuSubDropdown(sub).children(
                    MenuItem(sub, { value: "alpha" }).children("project-alpha"),
                    MenuItem(sub, { value: "beta" }).children("project-beta"),
                    MenuItem(sub, { value: "gamma" }).children("project-gamma")
                  )
                ]
              }),
              MenuDivider(menu),
              MenuItem(menu, { value: "save", rightSection: shortcut("⌘S") }).children("Save"),
              MenuItem(menu, { value: "save-as" }).children("Save as…")
            )
          ]
        }),
        MenubarMenu(menubar, {
          index: 1,
          width: 220,
          items: [
            { value: "undo", label: "Undo" },
            { value: "redo", label: "Redo" },
            { value: "cut", label: "Cut" },
            { value: "copy", label: "Copy" },
            { value: "paste", label: "Paste" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("Edit")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "undo", rightSection: shortcut("⌘Z") }).children("Undo"),
              MenuItem(menu, { value: "redo", rightSection: shortcut("⌘⇧Z") }).children("Redo"),
              MenuDivider(menu),
              MenuItem(menu, { value: "cut" }).children("Cut"),
              MenuItem(menu, { value: "copy" }).children("Copy"),
              MenuItem(menu, { value: "paste" }).children("Paste")
            )
          ]
        }),
        MenubarMenu(menubar, {
          index: 2,
          width: 220,
          items: [
            { value: "docs", label: "Documentation" },
            { value: "shortcuts", label: "Keyboard shortcuts" },
            { value: "about", label: "About" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("Help")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "docs" }).children("Documentation"),
              MenuItem(menu, { value: "shortcuts" }).children("Keyboard shortcuts"),
              MenuItem(menu, { value: "about" }).children("About")
            )
          ]
        })
      ]
    })
  }
})

export const meta = { centered: true }
