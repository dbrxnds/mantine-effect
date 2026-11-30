import type { Html } from "@effect/ui/html"
import { Table, TableTbody, TableTd, TableTh, TableTr } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => {
  const table = { variant: "vertical", layout: "fixed", withTableBorder: true } as const
  return Table(h, table).children(
    TableTbody(h, { table }).children(
      TableTr(h, { table }).children(
        TableTh(h, { table, w: 160 }).children("Epic name"),
        TableTd(h, { table }).children("7.x migration")
      ),
      TableTr(h, { table }).children(
        TableTh(h, { table }).children("Status"),
        TableTd(h, { table }).children("Open")
      ),
      TableTr(h, { table }).children(
        TableTh(h, { table }).children("Total issues"),
        TableTd(h, { table }).children("135")
      ),
      TableTr(h, { table }).children(
        TableTh(h, { table }).children("Total story points"),
        TableTd(h, { table }).children("874")
      ),
      TableTr(h, { table }).children(
        TableTh(h, { table }).children("Last updated at"),
        TableTd(h, { table }).children("September 26, 2024 17:41:26")
      )
    )
  )
}
