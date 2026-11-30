import type { Html } from "@effect/ui/html"
import { Checkbox, Stack } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    Checkbox(h, { checked: true, label: "regular checkbox", size: "lg", color: "lime.4" }),
    Checkbox(h, { autoContrast: true, checked: true, label: "autoContrast checkbox", size: "lg", color: "lime.4" })
  )

export const meta = { centered: true }
