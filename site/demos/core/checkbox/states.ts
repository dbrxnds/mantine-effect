import type { Html } from "@effect/ui/html"
import { Checkbox, Stack } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    Checkbox(h, { checked: false, label: "Default checkbox" }),
    Checkbox(h, { checked: false, indeterminate: true, label: "Indeterminate checkbox" }),
    Checkbox(h, { checked: true, label: "Checked checkbox" }),
    Checkbox(h, { checked: true, variant: "outline", label: "Outline checked checkbox" }),
    Checkbox(h, { variant: "outline", indeterminate: true, label: "Outline indeterminate checkbox" }),
    Checkbox(h, { disabled: true, label: "Disabled checkbox" }),
    Checkbox(h, { disabled: true, checked: true, label: "Disabled checked checkbox" }),
    Checkbox(h, { disabled: true, indeterminate: true, label: "Disabled indeterminate checkbox" })
  )
