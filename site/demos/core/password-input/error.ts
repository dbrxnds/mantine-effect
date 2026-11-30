import type { Html } from "@effect/ui/html"
import { PasswordInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    PasswordInput(h, { label: "Boolean error", placeholder: "Boolean error", error: true }),
    PasswordInput(h, { mt: "md", label: "With error message", placeholder: "With error message", error: "Invalid name" })
  )

export const meta = { centered: true, maxWidth: 340 }
