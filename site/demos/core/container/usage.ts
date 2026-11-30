import type { Html } from "@effect/ui/html"
import { Container } from "mantine-effect"

const demoProps = {
  bg: "var(--mantine-color-blue-light)",
  h: 50,
  mt: "md"
}

export const view = <Msg>(h: Html.H<Msg>) => [
  Container(h, { ...demoProps, mt: 0 }).children("Default Container"),
  Container(h, { size: "xs", ...demoProps }).children("xs Container"),
  Container(h, { px: 0, size: 480, ...demoProps }).children("480px Container without padding")
]
