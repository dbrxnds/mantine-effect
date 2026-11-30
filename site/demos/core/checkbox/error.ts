import type { Html } from "@effect/ui/html"
import { Checkbox, Stack } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    Checkbox(h, { label: "With boolean error", error: true }),
    Checkbox(h, { label: "With error message", error: "Must be checked" }),
    Checkbox(h, { label: "With error message", error: "No error styles", withErrorStyles: false })
  )

export const meta = { centered: true }
