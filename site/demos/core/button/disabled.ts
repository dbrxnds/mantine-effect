import type { Html } from "@effect/ui/html"
import { Button } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Button(h, { disabled: true }).children("Disabled button")

export const meta = { centered: true }
