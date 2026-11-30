import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ActionIcon, InlineStyles, MantineProvider, MantineProviderMessage } from "mantine-effect"
import { MoonIcon, SunIcon } from "#icons"

// Mantine's `dark` and `light` mixins, written out: they are selectors on
// the `data-mantine-color-scheme` attribute of <html>.
const css = `
.scheme-icon { width: 22px; height: 22px; }
[data-mantine-color-scheme="light"] .scheme-icon-light { display: none; }
[data-mantine-color-scheme="dark"] .scheme-icon-dark { display: none; }
`

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const Demo = Html.component({
  name: "ColorSchemesColorSchemeControlDemo",
  model: Schema.Struct({}),
  message: Msg,
  reads: { mantine: MantineProvider }
}).make({
  init: () => ({}),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggle: () =>
        $.send(
          MantineProvider,
          MantineProviderMessage.RequestedColorScheme({
            colorScheme: $.reads.mantine.computedColorScheme === "light" ? "dark" : "light"
          })
        )
    }),
  view: (h) =>
    h.div.children(
      InlineStyles(h, css),
      ActionIcon(h, {
        variant: "default",
        size: "xl",
        onPress: Msg.ClickedToggle(),
        attributes: { root: { "aria-label": "Toggle color scheme" } }
      }).children(
        SunIcon(h, { className: "scheme-icon scheme-icon-light" }),
        MoonIcon(h, { className: "scheme-icon scheme-icon-dark" })
      )
    )
})

export const meta = { centered: true }
