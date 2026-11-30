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
  render: (h, props) =>
    Grid(h, props).children(
      Col(h, { span: 3, h: 80 }, "1"),
      Col(h, { span: 3, h: 120 }, "2"),
      Col(h, { span: 3, h: 100 }, "3")
    ),
  code: `
import { Grid, GridCol } from "mantine-effect"

const view = (h) =>
  Grid(h, {{props}}).children(
    GridCol(h, { span: 3, h: 80 }).children("1"),
    GridCol(h, { span: 3, h: 120 }).children("2"),
    GridCol(h, { span: 3, h: 100 }).children("3")
  )
`,
  controls: [
    {
      prop: "justify",
      type: "select",
      initialValue: "flex-start",
      libraryValue: null,
      data: ["flex-start", "flex-end", "center", "space-between", "space-around"]
    },
    {
      prop: "align",
      type: "select",
      initialValue: "flex-start",
      libraryValue: null,
      data: ["flex-start", "flex-end", "center"]
    }
  ]
}
