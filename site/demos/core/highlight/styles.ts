import type { Html } from "@effect/ui/html"
import { Highlight } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Highlight(h, {
    ta: "center",
    highlight: ["highlighted", "default"],
    highlightStyles: {
      backgroundImage: "linear-gradient(45deg, var(--mantine-color-cyan-5), var(--mantine-color-indigo-5))",
      fontWeight: "700",
      webkitBackgroundClip: "text",
      webkitTextFillColor: "transparent"
    },
    children: "You can change styles of highlighted part if you do not like default styles"
  })
