import type { Html } from "@effect/ui/html"
import { JsonInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  JsonInput(h, { disabled: true, value: '{ "a": 1, "B": 2 }', label: "Disabled", placeholder: "Disabled" })

export const meta = { centered: true, maxWidth: 340 }
