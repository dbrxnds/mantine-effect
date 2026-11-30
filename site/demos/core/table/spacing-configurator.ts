import { Table, TableTbody, TableTd, TableTh, TableThead, TableTr } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const elements = [
  { position: 6, mass: 12.011, symbol: "C", name: "Carbon" },
  { position: 7, mass: 14.007, symbol: "N", name: "Nitrogen" },
  { position: 39, mass: 88.906, symbol: "Y", name: "Yttrium" },
  { position: 56, mass: 137.33, symbol: "Ba", name: "Barium" },
  { position: 58, mass: 140.12, symbol: "Ce", name: "Cerium" }
]

export const configurator: ConfiguratorDemo = {
  render: (h, table) =>
    Table(h, table).children(
      TableThead(h, { table }).children(
        TableTr(h, { table }).children(
          TableTh(h, { table }).children("Position"),
          TableTh(h, { table }).children("Name"),
          TableTh(h, { table }).children("Symbol")
        )
      ),
      TableTbody(h, { table }).children(
        ...elements.map((element) =>
          TableTr(h, { table }).key(element.name).children(
            TableTd(h, { table }).children(String(element.position)),
            TableTd(h, { table }).children(element.name),
            TableTd(h, { table }).children(element.symbol)
          )
        )
      )
    ),
  code: `
import { Table } from "mantine-effect"

const view = (h) => Table(h, {{props}}).children(/* ...rows */)
`,
  controls: [
    { prop: "horizontalSpacing", type: "size", libraryValue: "xs", initialValue: "xs" },
    { prop: "verticalSpacing", type: "size", initialValue: "xs", libraryValue: "xs" }
  ]
}
