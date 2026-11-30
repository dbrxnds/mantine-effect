import type { Html } from "@effect/ui/html"
import { Textarea } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Textarea(h, { placeholder: "Your comment", loading: true })

export const meta = { centered: true, maxWidth: 340 }
