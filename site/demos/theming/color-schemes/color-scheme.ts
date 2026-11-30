import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, MantineProvider, MantineProviderMessage } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedScheme: { colorScheme: Schema.Literals(["light", "dark", "auto"]) },
  ClickedClear: {}
})

export const Demo = Html.component({
  name: "ColorSchemesColorSchemeDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedScheme: ({ colorScheme }) =>
        $.send(MantineProvider, MantineProviderMessage.RequestedColorScheme({ colorScheme })),
      ClickedClear: () => $.send(MantineProvider, MantineProviderMessage.RequestedColorSchemeClear())
    }),
  view: (h) =>
    Group(h).children(
      Button(h, { onPress: Msg.ClickedScheme({ colorScheme: "light" }) }).children("Light"),
      Button(h, { onPress: Msg.ClickedScheme({ colorScheme: "dark" }) }).children("Dark"),
      Button(h, { onPress: Msg.ClickedScheme({ colorScheme: "auto" }) }).children("Auto"),
      Button(h, { onPress: Msg.ClickedClear() }).children("Clear")
    )
})

export const meta = { centered: true }
