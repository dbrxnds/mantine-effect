import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Rating } from "mantine-effect"
import { SmileyIcon, SmileyMehIcon, SmileyNervousIcon, SmileySadIcon, SmileyWinkIcon } from "#icons"

const icons = [SmileySadIcon, SmileyNervousIcon, SmileyIcon, SmileyMehIcon, SmileyWinkIcon]
const colors = ["red", "orange", "yellow", "lime", "green"]

const Msg = UiSchema.TaggedEnum({ Rated: { value: Schema.Number } })

export const Demo = Html.component({
  name: "RatingCustomSymbolDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0 }),
  update: { Rated: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => {
    const getEmptyIcon = (value: number) => icons[value - 1]?.(h, { size: 24 }) ?? null
    const getFullIcon = (value: number) =>
      icons[value - 1]?.(h, { size: 24, color: `var(--mantine-color-${colors[value - 1]}-7)` }) ?? null
    return Rating(h, {
      emptySymbol: getEmptyIcon,
      fullSymbol: getFullIcon,
      highlightSelectedOnly: true,
      value: model.value,
      onChange: (value) => Msg.Rated({ value })
    })
  }
})

export const meta = { centered: true }
