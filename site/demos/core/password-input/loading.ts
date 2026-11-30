import type { Html } from "@effect/ui/html"
import { PasswordInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => PasswordInput(h, { placeholder: "Your password", loading: true })

export const meta = { centered: true, maxWidth: 340 }
