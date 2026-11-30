import type { Html } from "@effect/ui/html"
import { PasswordInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  PasswordInput(h, { disabled: true, label: "Disabled password input", placeholder: "Disabled password input" })

export const meta = { centered: true, maxWidth: 340 }
