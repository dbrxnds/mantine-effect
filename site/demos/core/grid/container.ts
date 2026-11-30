import type { Html } from "@effect/ui/html"
import { Grid, GridCol, type GridColOptions } from "mantine-effect"

// A tinted column, as on mantine.dev
const Col = <Msg>(h: Html.H<Msg>, options: GridColOptions, label: string) =>
  GridCol(h, options).children(
    h.div
      .style({
        height: "100%",
        backgroundColor: "light-dark(var(--mantine-color-blue-0), var(--mantine-color-dark-4))",
        padding: "var(--mantine-spacing-md)",
        color: "light-dark(var(--mantine-color-blue-6), var(--mantine-color-dimmed))",
        fontSize: "var(--mantine-font-size-xl)",
        fontWeight: "bold",
        textAlign: "center"
      })
      .children(label)
  )

const grid = {
  type: "container",
  breakpoints: { xs: "100px", sm: "200px", md: "300px", lg: "400px", xl: "500px" }
} as const

export const view = <Msg>(h: Html.H<Msg>) =>
  // Wrapper div is added for demonstration purposes only.
  // It is not required in real projects.
  h.div.style({ resize: "horizontal", overflow: "hidden", maxWidth: "100%" }).children(
    Grid(h, grid).children(
      Col(h, { grid, span: { base: 12, md: 6, lg: 3 } }, "1"),
      Col(h, { grid, span: { base: 12, md: 6, lg: 3 } }, "2"),
      Col(h, { grid, span: { base: 12, md: 6, lg: 3 } }, "3"),
      Col(h, { grid, span: { base: 12, md: 6, lg: 3 } }, "4")
    )
  )
