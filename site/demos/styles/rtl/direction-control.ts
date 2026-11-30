import { UiSchema } from "@effect/ui"
import { Html, HtmlHead } from "@effect/ui/html"
import { DirectionProvider } from "@effect/ui-kit"
import { Schema } from "effect"
import { ActionIcon, Slider } from "mantine-effect"
import { TextAlignLeftIcon, TextAlignRightIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedToggleDirection: {}, MovedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "RtlDirectionControlDemo",
  model: Schema.Struct({ dir: Schema.Literals(["ltr", "rtl"]), value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ dir: "ltr" as const, value: 40 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggleDirection: () => $.evolve({ dir: (dir) => (dir === "rtl" ? "ltr" : "rtl") }),
      MovedSlider: ({ value }) => $.evolve({ value })
    }),
  // Sets dir on <html> while the component is mounted
  head: ({ model }) => [HtmlHead.dir(model.dir)],
  view: (h, model) =>
    DirectionProvider(h, {
      props: { direction: model.dir },
      view: () =>
        h.div.children(
          ActionIcon(h, {
            variant: "default",
            size: "lg",
            onPress: Msg.ClickedToggleDirection(),
            attributes: { root: { "aria-label": "Toggle direction" } }
          }).children(model.dir === "rtl" ? TextAlignLeftIcon(h) : TextAlignRightIcon(h)),
          Slider(h, { mt: "xl", value: model.value, onChange: (value) => Msg.MovedSlider({ value }) })
        )
    })
})

export const meta = { maxWidth: 340, centered: true }
