import type { Html } from "@effect/ui/html"
import { Radio, Stack } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { gap: 7 }).children(
    Radio(h, { variant: "light", checked: true, label: "Light radio" }),
    Radio(h, { variant: "light", color: "teal", checked: true, label: "Teal light radio" }),
    Radio(h, { variant: "light", color: "grape", checked: true, label: "Grape light radio" }),
    Radio(h, { variant: "light", color: "#e64980", checked: true, label: "Light radio with CSS color" })
  )

export const meta = { centered: true }
