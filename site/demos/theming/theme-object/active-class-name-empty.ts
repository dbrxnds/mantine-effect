import type { Html } from "@effect/ui/html"
import { createMantine } from "mantine-effect"

const { Button } = createMantine({ activeClassName: "" })

export const view = <Msg>(h: Html.H<Msg>) => Button(h).children("No active styles")

export const meta = { centered: true }
