import type { Html } from "@effect/ui/html"
import { Anchor } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Anchor(h, { href: "https://mantine.dev/", target: "_blank" }).children("Anchor component")
