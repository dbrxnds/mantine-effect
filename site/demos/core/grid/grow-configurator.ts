import type { Html } from "@effect/ui/html"
import { Grid, GridCol, type GridColOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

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
export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const grid = props
    return Grid(h, grid).children(
      Col(h, { grid, span: 4 }, "1"),
      Col(h, { grid, span: 4 }, "2"),
      Col(h, { grid, span: 4 }, "3"),
      Col(h, { grid, span: 4 }, "4"),
      Col(h, { grid, span: 4 }, "5")
    )
  },
  code: `
import { Grid, GridCol } from "mantine-effect"

const grid = {{props}}

const view = (h) =>
  Grid(h, grid).children(
    GridCol(h, { grid, span: 4 }).children("1"),
    GridCol(h, { grid, span: 4 }).children("2"),
    GridCol(h, { grid, span: 4 }).children("3"),
    GridCol(h, { grid, span: 4 }).children("4"),
    GridCol(h, { grid, span: 4 }).children("5")
  )
`,
  controls: [
    { prop: "grow", type: "boolean", initialValue: true, libraryValue: false },
    { prop: "gap", type: "size", initialValue: "md", libraryValue: "md" }
  ]
}
