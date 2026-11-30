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
  // The parts take the table's options as `table`: striping and borders are drawn by them.
  render: (h, table) =>
    Table(h, table).children(
      TableThead(h, { table }).children(
        TableTr(h, { table }).children(
          TableTh(h, { table }).children("Element position"),
          TableTh(h, { table }).children("Element name"),
          TableTh(h, { table }).children("Symbol"),
          TableTh(h, { table }).children("Atomic mass")
        )
      ),
      TableTbody(h, { table }).children(
        ...elements.map((element) =>
          TableTr(h, { table }).key(element.name).children(
            TableTd(h, { table }).children(String(element.position)),
            TableTd(h, { table }).children(element.name),
            TableTd(h, { table }).children(element.symbol),
            TableTd(h, { table }).children(String(element.mass))
          )
        )
      )
    ),
  code: `
import { Table } from "mantine-effect"

const view = (h) => {
  const table = {{props}}
  // Pass \`table\` to every part: TableThead(h, { table }), TableTr(h, { table })…
  return Table(h, table).children(/* ...rows */)
}
`,
  controls: [
    { prop: "striped", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "highlightOnHover", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "withTableBorder", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "withColumnBorders", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "withRowBorders", type: "boolean", initialValue: true, libraryValue: true }
  ]
}
