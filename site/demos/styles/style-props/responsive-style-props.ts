import type { Html } from "@effect/ui/html"
import { Box } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h, {
    w: { base: 200, sm: 400, lg: 500 },
    py: { base: "xs", sm: "md", lg: "xl" },
    bg: { base: "blue.7", sm: "red.7", lg: "green.7" },
    c: "#fff",
    ta: "center",
    mx: "auto"
  }).children("Box with responsive style props")
