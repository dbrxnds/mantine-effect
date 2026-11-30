import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Accordion, type AccordionItemParts, ActionIcon, Center } from "mantine-effect"
import { DotsThreeIcon } from "#icons"

// Mantine's `AccordionControl` wrapper: the control, then an ActionIcon next to it
const AccordionControl = <M>(h: Html.H<M>, accordionItem: AccordionItemParts<M>, label: string) =>
  Center(h).children(
    accordionItem.control().children(label),
    ActionIcon(h, { size: "lg", variant: "subtle", color: "gray", "aria-label": "More options" }).children(
      DotsThreeIcon(h, { size: 20 })
    )
  )

const Msg = UiSchema.TaggedEnum({ ToggledItem: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "AccordionSideControlsDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: null }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Accordion(h, {
      chevronPosition: "left",
      order: 3,
      value: model.value,
      onChange: (value) => Msg.ToggledItem({ value }),
      view: (accordion) => [
        accordion.item({ value: "item-1" }, (accordionItem) => [
          AccordionControl(h, accordionItem, "Control 1"),
          accordionItem.panel().children("Panel 1")
        ]),
        accordion.item({ value: "item-2" }, (accordionItem) => [
          AccordionControl(h, accordionItem, "Control 2"),
          accordionItem.panel().children("Panel 2")
        ]),
        accordion.item({ value: "item-3" }, (accordionItem) => [
          AccordionControl(h, accordionItem, "Control 3"),
          accordionItem.panel().children("Panel 3")
        ])
      ]
    })
})

export const meta = { centered: true, maxWidth: 400 }
