import type { Html } from "@effect/ui/html"
import { SimpleGrid } from "mantine-effect"

// A tinted cell, as on mantine.dev
const Item = <Msg>(h: Html.H<Msg>, label: string) =>
  h.div
    .style({
      backgroundColor: "light-dark(var(--mantine-color-blue-0), var(--mantine-color-dark-4))",
      padding: "var(--mantine-spacing-md)",
      color: "light-dark(var(--mantine-color-blue-6), var(--mantine-color-dimmed))",
      fontSize: "var(--mantine-font-size-xl)",
      fontWeight: "bold",
      textAlign: "center"
    })
    .children(label)

const items = <Msg>(h: Html.H<Msg>, count = 5) => Array.from({ length: count }, (_, index) => Item(h, `${index + 1}`))

export const view = <Msg>(h: Html.H<Msg>) =>
  // Wrapper div is added for demonstration purposes only,
  // it is not required in real projects
  h.div.style({ resize: "horizontal", overflow: "hidden", maxWidth: "100%" }).children(
    SimpleGrid(h, {
      type: "container",
      cols: { base: 1, "300px": 2, "500px": 5 },
      spacing: { base: 10, "300px": "xl" }
    }).children(items(h))
  )
