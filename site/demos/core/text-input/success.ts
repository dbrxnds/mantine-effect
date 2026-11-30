import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  TextInput(h, { label: "Text Input", placeholder: "Text Input", success: "Looks good!" })

export const meta = { centered: true, maxWidth: 340 }
