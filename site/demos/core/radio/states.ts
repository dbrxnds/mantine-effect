import type { Html } from "@effect/ui/html"
import { Radio, Stack } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    Radio(h, { checked: false, label: "Default radio" }),
    Radio(h, { checked: true, label: "Checked radio" }),
    Radio(h, { checked: true, variant: "outline", label: "Outline checked radio" }),
    Radio(h, { disabled: true, label: "Disabled radio" }),
    Radio(h, { disabled: true, checked: true, label: "Disabled checked radio" })
  )
