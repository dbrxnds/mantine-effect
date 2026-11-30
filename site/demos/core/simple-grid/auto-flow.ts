import type { Html } from "@effect/ui/html"
import { SimpleGrid, Stack, Text } from "mantine-effect"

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
  Stack(h).children(
    h.div.children(
      Text(h, { mb: "xs", fw: 500 }).children("auto-fill"),
      // auto-fill: empty tracks are preserved, items do not stretch
      SimpleGrid(h, { minColWidth: "200px", autoFlow: "auto-fill" }).children(items(h, 3))
    ),
    h.div.children(
      Text(h, { mb: "xs", fw: 500 }).children("auto-fit"),
      // auto-fit: empty tracks are collapsed, items stretch to fill the row
      SimpleGrid(h, { minColWidth: "200px", autoFlow: "auto-fit" }).children(items(h, 3))
    )
  )
