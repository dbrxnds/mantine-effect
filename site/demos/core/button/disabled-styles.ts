import type { Html } from "@effect/ui/html"
import { Button, InlineStyles } from "mantine-effect"

// Demo.module.css
const css = `
.demo-disabled-styles-button {
  &:disabled,
  &[data-disabled] {
    border-color: light-dark(var(--mantine-color-gray-3), var(--mantine-color-dark-4));
    background-color: transparent;
  }
}
`

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    Button(h, { className: "demo-disabled-styles-button", disabled: true }).children("Disabled with styles")
  )

export const meta = { centered: true }
