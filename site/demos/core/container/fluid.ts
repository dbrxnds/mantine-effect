import type { Html } from "@effect/ui/html"
import { Container } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Container(h, { fluid: true, h: 50, bg: "var(--mantine-color-blue-light)" }).children(
    "Fluid container has 100% max-width"
  )
