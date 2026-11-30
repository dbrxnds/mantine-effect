import type { Html } from "@effect/ui/html"
import { createMantine, MantineStyles, themeCss } from "mantine-effect"

const mantine = createMantine({
  fontFamily: "Verdana, sans-serif",
  fontFamilyMonospace: "Monaco, Courier, monospace",
  headings: { fontFamily: "Outfit, sans-serif" }
})
const { Button, Code, Title } = mantine

// Fonts are CSS variables. In an app, MantineStyles(h, mantine.css) sets them
// on :root; this demo scopes them to its own element.
export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.class("fonts-demo").children(
    MantineStyles(h, themeCss(mantine.theme, { cssVariablesSelector: ".fonts-demo" })),
    Title(h, { order: 3 }).children("Outfit or sans-serif title"),
    Button(h).children("Verdana button"),
    Code(h).children("Monaco, Courier Code")
  )
