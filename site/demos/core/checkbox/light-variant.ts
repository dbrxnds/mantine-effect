import type { Html } from "@effect/ui/html"
import { Checkbox, Stack } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { gap: 7 }).children(
    Checkbox(h, { variant: "light", checked: true, label: "Light checkbox" }),
    Checkbox(h, { variant: "light", indeterminate: true, label: "Light indeterminate checkbox" }),
    Checkbox(h, { variant: "light", color: "teal", checked: true, label: "Teal light checkbox" }),
    Checkbox(h, { variant: "light", color: "grape", checked: true, label: "Grape light checkbox" }),
    Checkbox(h, { variant: "light", color: "#e64980", checked: true, label: "Light checkbox with CSS color" })
  )

export const meta = { centered: true }
