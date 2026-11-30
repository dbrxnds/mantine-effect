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

export const view = <Msg>(h: Html.H<Msg>) =>
  Grid(h, { gap: "md", rowGap: "xl", columnGap: "sm" }).children(
    ["1", "2", "3", "4", "5", "6", "7", "8"].map((label) => Col(h, { span: 3 }, label))
  )
