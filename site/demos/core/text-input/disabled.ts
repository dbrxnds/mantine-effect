import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  TextInput(h, { disabled: true, label: "Disabled input", placeholder: "Disabled input" })

export const meta = { centered: true, maxWidth: 340 }
