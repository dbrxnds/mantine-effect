import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ActionIcon, ActionIconGroup, ActionIconGroupSection } from "mantine-effect"
import { CaretDownIcon, CaretUpIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedDecrement: {}, ClickedIncrement: {} })

export const Demo = Html.component({
  name: "ActionIconGroupSectionDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 135 }),
  update: {
    ClickedDecrement: ($) => $.evolve({ value: (value) => Math.max(value - 1, 0) }),
    ClickedIncrement: ($) => $.evolve({ value: (value) => value + 1 })
  },
  view: (h, model) =>
    ActionIconGroup(h).children(
      ActionIcon(h, {
        variant: "default",
        size: "lg",
        onPress: Msg.ClickedDecrement(),
        "aria-label": "Decrement value"
      }).children(CaretDownIcon(h, { color: "var(--mantine-color-red-text)" })),
      ActionIconGroupSection(h, { variant: "default", size: "lg", bg: "var(--mantine-color-body)", miw: 60 }).children(
        String(model.value)
      ),
      ActionIcon(h, {
        variant: "default",
        size: "lg",
        onPress: Msg.ClickedIncrement(),
        "aria-label": "Increment value"
      }).children(CaretUpIcon(h, { color: "var(--mantine-color-teal-text)" }))
    )
})

export const meta = { centered: true }
