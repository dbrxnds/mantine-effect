import type { Html } from "@effect/ui/html"
import { NumberFormatter } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  h.div.children("With default separator: ", NumberFormatter(h, { thousandSeparator: true, value: 1000000 })),
  h.div.children(
    "With custom separator: ",
    NumberFormatter(h, { thousandSeparator: ".", decimalSeparator: ",", value: 1000000 })
  )
]

export const meta = { centered: true }
