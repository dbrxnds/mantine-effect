import type { Html } from "@effect/ui/html"
import { Divider } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  Divider(h, { my: "sm" }),
  Divider(h, { my: "sm", variant: "dashed" }),
  Divider(h, { my: "sm", variant: "dotted" })
]
