import type { Html } from "@effect/ui/html"
import { Code, createMantine, defaultCssVariablesResolver, Table, Title } from "mantine-effect"

// Every variable of the default theme, as `themeCss` writes them.
const { variables, light, dark } = defaultCssVariablesResolver(createMantine().theme)

const section = <Msg>(h: Html.H<Msg>, title: string, entries: Readonly<Record<string, string | undefined>>) => [
  Title(h, { order: 3, mt: "lg", mb: "xs" }).children(title),
  Table(h, {
    striped: true,
    withTableBorder: true,
    data: {
      head: ["Variable", "Value"],
      body: Object.entries(entries).map(([name, value]) => [Code(h).children(name), value ?? ""])
    }
  })
]

export const view = <Msg>(h: Html.H<Msg>) => [
  ...section(h, ":root", variables),
  ...section(h, ":root[data-mantine-color-scheme=\"light\"]", light),
  ...section(h, ":root[data-mantine-color-scheme=\"dark\"]", dark)
]

export const meta = { withPadding: true }
