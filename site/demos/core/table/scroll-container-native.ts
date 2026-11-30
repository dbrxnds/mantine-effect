import type { Html } from "@effect/ui/html"
import { Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr } from "mantine-effect"

const elements = [
  { position: 6, mass: 12.011, symbol: "C", name: "Carbon" },
  { position: 7, mass: 14.007, symbol: "N", name: "Nitrogen" },
  { position: 39, mass: 88.906, symbol: "Y", name: "Yttrium" },
  { position: 56, mass: 137.33, symbol: "Ba", name: "Barium" },
  { position: 58, mass: 140.12, symbol: "Ce", name: "Cerium" }
]

export const view = <Msg>(h: Html.H<Msg>) => {
  const rows = elements.map((element) =>
    TableTr(h).key(element.name).children(
      TableTd(h).children(String(element.position)),
      TableTd(h).children(element.name),
      TableTd(h).children(element.symbol),
      TableTd(h).children(String(element.mass))
    )
  )

  return TableScrollContainer(h, {
    minWidth: 500,
    type: "native",
    children: Table(h).children(
      TableThead(h).children(
        TableTr(h).children(
          TableTh(h).children("Element position"),
          TableTh(h).children("Element name"),
          TableTh(h).children("Symbol"),
          TableTh(h).children("Atomic mass")
        )
      ),
      TableTbody(h).children(...rows)
    )
  })
}
