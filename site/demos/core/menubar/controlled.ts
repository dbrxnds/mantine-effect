import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, MenuItem, Menubar, MenubarDropdown, MenubarMenu, MenubarTarget, Stack } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedOpenIndex: { index: Schema.NullOr(Schema.Number) } })

export const Demo = Html.component({
  name: "MenubarControlledDemo",
  model: Schema.Struct({ openIndex: Schema.NullOr(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ openIndex: null }),
  update: { ChangedOpenIndex: ($, { index }) => $.evolve({ openIndex: index }) },
  view: (h, model) =>
    Stack(h).children(
      Group(h).children(
        Button(h, { variant: "default", onPress: Msg.ChangedOpenIndex({ index: 0 }) }).children("Open File"),
        Button(h, { variant: "default", onPress: Msg.ChangedOpenIndex({ index: 1 }) }).children("Open Edit"),
        Button(h, { variant: "default", onPress: Msg.ChangedOpenIndex({ index: null }) }).children("Close all")
      ),
      Menubar(h, {
        openIndex: model.openIndex,
        onOpenChange: (index) => Msg.ChangedOpenIndex({ index }),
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
    )
})

export const meta = { centered: true }
