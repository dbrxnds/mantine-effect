import type { Html } from "@effect/ui/html"
import { NumberFormatter } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  h.div.children("With prefix: ", NumberFormatter(h, { prefix: "$ ", value: 100 })),
  h.div.children("With suffix: ", NumberFormatter(h, { value: 100, suffix: " RUB" }))
]

export const meta = { centered: true }
