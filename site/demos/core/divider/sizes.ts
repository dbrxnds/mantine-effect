import type { Html } from "@effect/ui/html"
import { Divider } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  Divider(h, { my: "xs", size: "xs" }),
  Divider(h, { my: "xs", size: "sm" }),
  Divider(h, { my: "xs", size: "md" }),
  Divider(h, { my: "xs", size: "lg" }),
  Divider(h, { my: "xs", size: "xl" }),
  Divider(h, { my: "xs", size: 10 })
]
