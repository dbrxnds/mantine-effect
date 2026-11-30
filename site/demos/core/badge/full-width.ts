import type { Html } from "@effect/ui/html"
import { Badge } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Badge(h, { fullWidth: true }).children("Full width badge")

export const meta = { maxWidth: 400 }
