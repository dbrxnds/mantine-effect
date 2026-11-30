import type { Html } from "@effect/ui/html"
import { Button } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Button(h, { fullWidth: true }).children("Full width button")
