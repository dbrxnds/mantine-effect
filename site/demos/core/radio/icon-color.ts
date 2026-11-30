import type { Html } from "@effect/ui/html"
import { Radio } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Radio(h, {
    iconColor: "dark.8",
    color: "lime.4",
    label: "Custom icon color",
    name: "check",
    value: "check",
    checked: true
  })

export const meta = { centered: true }
