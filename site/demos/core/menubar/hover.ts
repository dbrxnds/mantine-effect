import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MenuItem, Menubar, MenubarDropdown, MenubarMenu, MenubarTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedOpenIndex: { index: Schema.NullOr(Schema.Number) } })

export const Demo = Html.component({
  name: "MenubarHoverDemo",
  model: Schema.Struct({ openIndex: Schema.NullOr(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ openIndex: null }),
  update: { ChangedOpenIndex: ($, { index }) => $.evolve({ openIndex: index }) },
  view: (h, model) =>
    Menubar(h, {
      openIndex: model.openIndex,
      onOpenChange: (index) => Msg.ChangedOpenIndex({ index }),
      trigger: "hover",
      children: (menubar) => [
        MenubarMenu(menubar, {
          index: 0,
          width: 220,
          items: [
            { value: "new-file", label: "New file" },
            { value: "new-window", label: "New window" },
            { value: "save", label: "Save" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("File")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "new-file" }).children("New file"),
              MenuItem(menu, { value: "new-window" }).children("New window"),
              MenuItem(menu, { value: "save" }).children("Save")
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
            { value: "copy", label: "Copy" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("Edit")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "undo" }).children("Undo"),
              MenuItem(menu, { value: "redo" }).children("Redo"),
              MenuItem(menu, { value: "cut" }).children("Cut"),
              MenuItem(menu, { value: "copy" }).children("Copy")
            )
          ]
        }),
        MenubarMenu(menubar, {
          index: 2,
          width: 220,
          items: [
            { value: "zoom-in", label: "Zoom in" },
            { value: "zoom-out", label: "Zoom out" },
            { value: "reset", label: "Reset zoom" }
          ],
          children: (menu) => [
            MenubarTarget(menu, h.button.children("View")),
            MenubarDropdown(menu).children(
              MenuItem(menu, { value: "zoom-in" }).children("Zoom in"),
              MenuItem(menu, { value: "zoom-out" }).children("Zoom out"),
              MenuItem(menu, { value: "reset" }).children("Reset zoom")
            )
          ]
        })
      ]
    })
})

export const meta = { centered: true }
