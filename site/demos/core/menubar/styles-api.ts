import { MenuItem, Menubar, MenubarDropdown, MenubarMenu, MenubarTarget } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Menubar",
  render: (h, props) =>
    Menubar(h, {
      ...props,
      openIndex: null,
      children: (menubar) => [
        MenubarMenu(menubar, {
          index: 0,
          width: 220,
          items: [
            { value: "new-file", label: "New file" },
            { value: "save", label: "Save" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("File")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "new-file" }).children("New file"),
              MenuItem(menu, { value: "save" }).children("Save")
            )
          ]
        }),
        MenubarMenu(menubar, {
          index: 1,
          width: 220,
          items: [
            { value: "undo", label: "Undo" },
            { value: "redo", label: "Redo" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("Edit")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "undo" }).children("Undo"),
              MenuItem(menu, { value: "redo" }).children("Redo")
            )
          ]
        })
      ]
    }),
  code: `
import { MenuItem, Menubar, MenubarDropdown, MenubarMenu, MenubarTarget } from "mantine-effect"

const view = (h, model) =>
  Menubar(h, {
    openIndex: model.openIndex,
    onOpenChange: (index) => Msg.ChangedOpenIndex({ index }){{, props}},
    children: (menubar) => [
      MenubarMenu(menubar, {
        index: 0,
        width: 220,
        items: [
          { value: "new-file", label: "New file" },
          { value: "save", label: "Save" }
        ],
        children: (menu) => [
          MenubarTarget(menu, h.button.children("File")),
          MenubarDropdown(menu).children(
            MenuItem(menu, { value: "new-file" }).children("New file"),
            MenuItem(menu, { value: "save" }).children("Save")
          )
        ]
      }),
      MenubarMenu(menubar, {
        index: 1,
        width: 220,
        items: [
          { value: "undo", label: "Undo" },
          { value: "redo", label: "Redo" }
        ],
        children: (menu) => [
          MenubarTarget(menu, h.button.children("Edit")),
          MenubarDropdown(menu).children(
            MenuItem(menu, { value: "undo" }).children("Undo"),
            MenuItem(menu, { value: "redo" }).children("Redo")
          )
        ]
      })
    ]
  })
`
}

export const meta = { centered: true }
