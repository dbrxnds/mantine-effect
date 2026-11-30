import type { Html } from "@effect/ui/html"
import { ActionIcon, InlineStyles } from "mantine-effect"
import { HeartIcon } from "#icons"

// Demo.module.css
const css = `
.demo-disabled-styles-action-icon {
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
    ActionIcon(h, {
      size: "xl",
      className: "demo-disabled-styles-action-icon",
      disabled: true,
      "aria-label": "Disabled with styles"
    }).children(HeartIcon(h))
  )

export const meta = { centered: true }
