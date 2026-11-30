import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Stack, Text, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  UpdatedName: { name: Schema.String },
  ClickedSave: {}
})

export const Demo = Html.component({
  name: "GettingStartedFirstComponentDemo",
  model: Schema.Struct({ name: Schema.String, saved: Schema.String }),
  message: Msg
}).make({
  init: () => ({ name: "", saved: "" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedName: ({ name }) => $.evolve({ name }),
      ClickedSave: () => $.evolve({ saved: $.model.name })
    }),
  view: (h, model) =>
    Stack(h).children(
      TextInput(h, {
        label: "Name",
        placeholder: "Your name",
        value: model.name,
        onChange: (name) => Msg.UpdatedName({ name })
      }),
      Group(h, { justify: "flex-end" }).children(
        Button(h, { variant: "light", color: "teal", onPress: Msg.ClickedSave() }).children("Save")
      ),
      Text(h, { size: "sm", c: "dimmed" }).children(
        model.saved === "" ? "Nothing saved yet" : `Saved: ${model.saved}`
      )
    )
})

export const meta = { maxWidth: 400 }
