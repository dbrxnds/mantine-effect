import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Accordion } from "mantine-effect"
import { CameraIcon, ImageIcon, PrinterIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ToggledItem: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "AccordionIconsDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "photos" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Accordion(h, {
      variant: "filled",
      value: model.value,
      onChange: (value) => Msg.ToggledItem({ value }),
      order: 3,
      mih: 200,
      view: (accordion) => [
        accordion.item({ value: "photos" }, (accordionItem) => [
          accordionItem.control({ icon: ImageIcon(h, { size: 22, color: "var(--mantine-color-dimmed)" }) })
            .children("Recent photos"),
          accordionItem.panel().children("Content")
        ]),
        accordion.item({ value: "print" }, (accordionItem) => [
          accordionItem.control({ icon: PrinterIcon(h, { size: 22, color: "var(--mantine-color-dimmed)" }) })
            .children("Print photos"),
          accordionItem.panel().children("Content")
        ]),
        accordion.item({ value: "camera" }, (accordionItem) => [
          accordionItem.control({ icon: CameraIcon(h, { size: 22, color: "var(--mantine-color-dimmed)" }) })
            .children("CameraIcon settings"),
          accordionItem.panel().children("Content")
        ])
      ]
    })
})

export const meta = { maxWidth: 400, centered: true, defaultExpanded: false }
