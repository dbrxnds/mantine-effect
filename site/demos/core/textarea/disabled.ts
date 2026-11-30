import type { Html } from "@effect/ui/html"
import { Textarea } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Textarea(h, { label: "Disabled", placeholder: "Your comment", disabled: true })

export const meta = { centered: true, maxWidth: 340 }
