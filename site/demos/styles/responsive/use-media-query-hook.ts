import { UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, em, Tooltip } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedMobile: { mobile: Schema.Boolean } })

export const Demo = Html.component({
  name: "ResponsiveUseMediaQueryHookDemo",
  model: Schema.Struct({ mobile: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ mobile: false }),
  update: ($, message) => Msg.match(message, { ChangedMobile: ({ mobile }) => $.evolve({ mobile }) }),
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(`(max-width: ${em(750)})`, (mobile) => Msg.ChangedMobile({ mobile }))
  ],
  view: (h, model) =>
    Tooltip(h, {
      label: model.mobile ? "Mobile" : "Desktop",
      children: Button(h).children("Hover me")
    })
})

export const meta = { centered: true }
