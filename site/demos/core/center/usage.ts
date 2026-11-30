import type { Html } from "@effect/ui/html"
import { Box, Center } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Center(h, { maw: 400, h: 100, bg: "var(--mantine-color-gray-light)" }).children(
    Box(h, { bg: "var(--mantine-color-blue-light)" }).children("All elements inside Center are centered")
  )
