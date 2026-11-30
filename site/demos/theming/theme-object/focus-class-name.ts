import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

// Use :focus when you want the focus ring to be visible when the control is clicked,
// or :focus-visible to show it only when the user navigates with the keyboard.
const css = `
.custom-focus:focus {
  outline: 2px solid var(--mantine-color-red-filled);
  outline-offset: 3px;
}
`

const { Button } = createMantine({ focusClassName: "custom-focus" })

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Button(h).children("Click button to see custom focus ring")
]

export const meta = { centered: true }
