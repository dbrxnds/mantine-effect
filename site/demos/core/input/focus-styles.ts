import type { Html } from "@effect/ui/html"
import { InlineStyles, Input, TextInput } from "mantine-effect"

// Demo.module.css
const css = `
.demo-focus-styles-input {
  transition: none;

  &:focus-within {
    outline: 2px solid var(--mantine-color-blue-filled);
    border-color: transparent;
  }
}
`

const classes = { input: "demo-focus-styles-input" }

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    Input(h, { placeholder: "Regular Input component", classNames: classes }),
    TextInput(h, {
      placeholder: "TextInput component",
      label: "TextInput component",
      mt: "md",
      classNames: classes
    })
  )

export const meta = { centered: true, maxWidth: 340 }
