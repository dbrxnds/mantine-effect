import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedDefaultPage: { page: Schema.Number },
  ChangedAutoContrastPage: { page: Schema.Number }
})

export const Demo = Html.component({
  name: "PaginationAutoContrastDemo",
  model: Schema.Struct({ defaultPage: Schema.Number, autoContrastPage: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ defaultPage: 1, autoContrastPage: 1 }),
  update: {
    ChangedDefaultPage: ($, { page }) => $.evolve({ defaultPage: page }),
    ChangedAutoContrastPage: ($, { page }) => $.evolve({ autoContrastPage: page })
  },
  view: (h, model) =>
    h.div.children(
      Text(h).children("autoContrast: off"),
      Pagination(h, {
        key: "default",
        total: 10,
        color: "lime.4",
        value: model.defaultPage,
        onChange: (page) => Msg.ChangedDefaultPage({ page })
      }),
      Text(h, { mt: "md" }).children("autoContrast: on"),
      Pagination(h, {
        key: "auto-contrast",
        total: 10,
        autoContrast: true,
        color: "lime.4",
        value: model.autoContrastPage,
        onChange: (page) => Msg.ChangedAutoContrastPage({ page })
      })
    )
})

export const meta = { centered: true }
