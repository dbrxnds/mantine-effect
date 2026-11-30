import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ButtonGroup, ButtonGroupSection } from "mantine-effect"
import { CaretDownIcon, CaretUpIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedDecrement: {}, ClickedIncrement: {} })

export const Demo = Html.component({
  name: "ButtonGroupSectionDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 135 }),
  update: {
    ClickedDecrement: ($) => $.evolve({ value: (value) => Math.max(value - 1, 0) }),
    ClickedIncrement: ($) => $.evolve({ value: (value) => value + 1 })
  },
  view: (h, model) =>
    ButtonGroup(h).children(
      Button(h, { variant: "default", onPress: Msg.ClickedDecrement() }).children(
        CaretDownIcon(h, { color: "var(--mantine-color-red-text)" })
      ),
      ButtonGroupSection(h, { variant: "default", bg: "var(--mantine-color-body)", miw: 80 }).children(
        String(model.value)
      ),
      Button(h, { variant: "default", onPress: Msg.ClickedIncrement() }).children(
        CaretUpIcon(h, { color: "var(--mantine-color-teal-text)" })
      )
    )
})

export const meta = { centered: true }
