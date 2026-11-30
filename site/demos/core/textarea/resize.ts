import type { Html } from "@effect/ui/html"
import { Textarea } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Textarea(h, { resize: "vertical", label: "Disabled", placeholder: "Your comment" })

export const meta = { centered: true, maxWidth: 340 }
