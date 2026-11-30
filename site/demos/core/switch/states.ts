import type { Html } from "@effect/ui/html"
import { Stack, Switch } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h).children(
    Switch(h, { checked: false, value: "value", label: "Default switch" }),
    Switch(h, { checked: true, value: "value", label: "Checked switch" }),
    Switch(h, { disabled: true, value: "value", label: "Disabled switch" }),
    Switch(h, { checked: true, disabled: true, value: "value", label: "Disabled checked switch" })
  )

export const meta = { centered: true }
