import type { Html } from "@effect/ui/html"
import { Box, InlineStyles, Switch } from "mantine-effect"

// Demo.module.css
const css = `
.switch-track {
  transition: background-color 200ms ease, border-color 200ms ease;
}
input:checked + .switch-track {
  background-color: var(--mantine-color-lime-5);
  border-color: var(--mantine-color-lime-5);
}
input:checked + .switch-track > .switch-thumb {
  background-color: var(--mantine-color-black);
}
input:checked + .switch-track > .switch-thumb::before {
  background-color: var(--mantine-color-lime-5);
}
`

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h).children(
    InlineStyles(h, css),
    Switch(h, { classNames: { track: "switch-track", thumb: "switch-thumb" }, size: "lg" })
  )

export const meta = { centered: true, defaultExpanded: false }
