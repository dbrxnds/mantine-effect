import type { Html } from "@effect/ui/html"
import { CheckIcon, Radio } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Radio(h, {
    icon: (props) => CheckIcon(h, props),
    label: "Custom check icon",
    name: "check",
    value: "check",
    checked: true
  })

export const meta = { centered: true }
