import type { Html } from "@effect/ui/html"
import { Table, TableCaption, TableTbody, TableTd, TableTfoot, TableTh, TableThead, TableTr } from "mantine-effect"

const elements = [
  { position: 6, mass: 12.011, symbol: "C", name: "Carbon" },
  { position: 7, mass: 14.007, symbol: "N", name: "Nitrogen" },
  { position: 39, mass: 88.906, symbol: "Y", name: "Yttrium" },
  { position: 56, mass: 137.33, symbol: "Ba", name: "Barium" },
  { position: 58, mass: 140.12, symbol: "Ce", name: "Cerium" }
]

export const view = <Msg>(h: Html.H<Msg>) => {
  const table = { captionSide: "bottom" } as const
  const rows = elements.map((element) =>
    TableTr(h, { table }).key(element.name).children(
      TableTd(h, { table }).children(String(element.position)),
      TableTd(h, { table }).children(element.name),
      TableTd(h, { table }).children(element.symbol),
      TableTd(h, { table }).children(String(element.mass))
    )
  )
  const ths = TableTr(h, { table }).children(
    TableTh(h, { table }).children("Element position"),
    TableTh(h, { table }).children("Element name"),
    TableTh(h, { table }).children("Symbol"),
    TableTh(h, { table }).children("Atomic mass")
  )

  return Table(h, table).children(
    TableCaption(h, { table }).children("Some elements from periodic table"),
    TableThead(h, { table }).children(ths),
    TableTbody(h, { table }).children(...rows),
    TableTfoot(h, { table }).children(ths)
  )
}
