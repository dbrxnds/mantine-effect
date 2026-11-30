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
  SimpleGrid(h, {
    cols: { base: 1, sm: 2, lg: 5 },
    spacing: { base: 10, sm: "xl" },
    verticalSpacing: { base: "md", sm: "xl" }
  }).children(items(h))
