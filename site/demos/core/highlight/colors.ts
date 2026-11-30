import type { Html } from "@effect/ui/html"
import { Highlight } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Highlight(h, {
    highlight: [
      { text: "error", color: "red" },
      { text: "warning", color: "yellow" },
      { text: "success", color: "green" }
    ],
    children: "Error: Invalid input. Warning: Check this field. Success: All tests passed."
  })
