import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Switch } from "mantine-effect"
import { CheckIcon, XIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "SwitchThumbIconDemo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: { ToggledChecked: ($, { checked }) => $.evolve({ checked }) },
  view: (h, model) =>
    Switch(h, {
      checked: model.checked,
      onChange: (checked) => Msg.ToggledChecked({ checked }),
      color: "teal",
      size: "md",
      label: "Switch with thumb icon",
      thumbIcon: model.checked
        ? CheckIcon(h, { size: 12, color: "var(--mantine-color-teal-6)" })
        : XIcon(h, { size: 12, color: "var(--mantine-color-red-6)" })
    })
})

export const meta = { centered: true }
