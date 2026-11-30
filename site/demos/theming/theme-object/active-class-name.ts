import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

const css = `
.custom-active {
  transition: transform 50ms ease-in-out;
}
.custom-active:active {
  transform: scale(0.97);
}
`

const { Button } = createMantine({ activeClassName: "custom-active" })

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Button(h).children("Press me to see active styles")
]

export const meta = { centered: true }
