import type { Html } from "@effect/ui/html"
import { Table, TableCaption, TableTbody, TableTd, TableTh, TableThead, TableTr } from "mantine-effect"

const elements = [
  { position: 6, mass: 12.011, symbol: "C", name: "Carbon" },
  { position: 7, mass: 14.007, symbol: "N", name: "Nitrogen" },
  { position: 39, mass: 88.906, symbol: "Y", name: "Yttrium" },
  { position: 56, mass: 137.33, symbol: "Ba", name: "Barium" },
  { position: 58, mass: 140.12, symbol: "Ce", name: "Cerium" }
]

export const view = <Msg>(h: Html.H<Msg>) => {
  // The parts take the table's options as `table`, as Mantine's read them from context.
  const table = { stickyHeader: true, stickyHeaderOffset: 60 }
  const rows = elements.map((element) =>
    TableTr(h, { table }).key(element.name).children(
      TableTd(h, { table }).children(String(element.position)),
      TableTd(h, { table }).children(element.name),
      TableTd(h, { table }).children(element.symbol),
      TableTd(h, { table }).children(String(element.mass))
    )
  )

  return Table(h, table).children(
    TableThead(h, { table }).children(
      TableTr(h, { table }).children(
        TableTh(h, { table }).children("Element position"),
        TableTh(h, { table }).children("Element name"),
        TableTh(h, { table }).children("Symbol"),
        TableTh(h, { table }).children("Atomic mass")
      )
    ),
    TableTbody(h, { table }).children(...rows),
    TableCaption(h, { table }).children("Scroll page to see sticky thead")
  )
}
