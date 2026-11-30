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

// The columns read `columns` from the grid through their `grid` option
const grid = { columns: 24 }

export const view = <Msg>(h: Html.H<Msg>) =>
  Grid(h, grid).children(
    Col(h, { grid, span: 12 }, "1"),
    Col(h, { grid, span: 6 }, "2"),
    Col(h, { grid, span: 6 }, "3")
  )
