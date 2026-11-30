import type { Html } from "@effect/ui/html"
import { PasswordInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  PasswordInput(h, { label: "Password Input", placeholder: "Password Input", success: "Looks good!" })

export const meta = { centered: true, maxWidth: 340 }
