import type { Html } from "@effect/ui/html"
import { SimpleGrid } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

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

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SimpleGrid(h, props).children(items(h)),
  code: `
import { SimpleGrid } from "mantine-effect"

const view = (h) =>
  SimpleGrid(h, {{props}}).children(
    h.div.children("1"),
    h.div.children("2"),
    h.div.children("3"),
    h.div.children("4"),
    h.div.children("5")
  )
`,
  controls: [
    { prop: "cols", type: "number", initialValue: 3, min: 1, max: 6, step: 1, libraryValue: null },
    { prop: "spacing", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "verticalSpacing", type: "size", initialValue: "md", libraryValue: "md" }
  ]
}
