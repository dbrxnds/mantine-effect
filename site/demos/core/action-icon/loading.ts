import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ActionIcon, Group, Switch } from "mantine-effect"
import { HeartIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ToggledLoading: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "ActionIconLoadingDemo",
  model: Schema.Struct({ loading: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ loading: false }),
  update: ($, { checked }) => $.evolve({ loading: checked }),
  view: (h, model) =>
    h.div.children(
      // A `key` animates the loader in and out
      Group(h).children(
        ActionIcon(h, { key: "filled", loading: model.loading, "aria-label": "Like" }).children(HeartIcon(h, { size: 18 })),
        ActionIcon(h, { key: "light", variant: "light", loading: model.loading, "aria-label": "Like" }).children(
          HeartIcon(h, { size: 18 })
        ),
        ActionIcon(h, { key: "outline", variant: "outline", loading: model.loading, "aria-label": "Like" }).children(
          HeartIcon(h, { size: 18 })
        )
      ),
      Switch(h, {
        checked: model.loading,
        onChange: (checked) => Msg.ToggledLoading({ checked }),
        label: "Loading state",
        mt: "md"
      })
    )
})

export const meta = { centered: true }
