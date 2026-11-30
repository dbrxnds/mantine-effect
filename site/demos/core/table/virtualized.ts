import { VirtualList } from "@effect/ui-kit"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Table, TableScrollContainer, TableTbody, TableTd, TableTh, TableThead, TableTr } from "mantine-effect"

interface RowData {
  id: number
  name: string
  email: string
  company: string
  city: string
}

const generateData = (count: number): Array<RowData> => {
  const names = [
    "James Smith",
    "Maria Garcia",
    "Robert Johnson",
    "Linda Williams",
    "Michael Brown",
    "Barbara Jones",
    "David Miller",
    "Susan Davis",
    "Richard Wilson",
    "Jessica Moore",
    "Charles Taylor",
    "Sarah Anderson",
    "Thomas Jackson",
    "Karen White",
    "Daniel Harris",
    "Nancy Martin",
    "Matthew Thompson",
    "Lisa Robinson",
    "Anthony Clark",
    "Betty Lewis"
  ]

  const companies = [
    "Acme Corp",
    "Globex Inc",
    "Initech",
    "Umbrella Corp",
    "Stark Industries",
    "Wayne Enterprises",
    "Cyberdyne Systems",
    "Oscorp",
    "Hooli",
    "Pied Piper"
  ]

  const cities = [
    "New York",
    "Los Angeles",
    "Chicago",
    "Houston",
    "Phoenix",
    "San Antonio",
    "San Diego",
    "Dallas",
    "Austin",
    "Seattle"
  ]

  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: names[index % names.length]!,
    email: `user${index + 1}@example.com`,
    company: companies[index % companies.length]!,
    city: cities[index % cities.length]!
  }))
}

const data = generateData(5000)
const ROW_HEIGHT = 36

// @effect/ui-kit's VirtualList renders only the rows near the visible part of
// the nearest scrolling element, the container's viewport, and stands in for
// the others with spacer rows in the `tbody`.
export const Demo = Html.component({
  name: "TableVirtualizedDemo",
  model: Schema.Struct({}),
  message: Schema.Never
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const table = { stickyHeader: true, layout: "fixed" } as const
    return TableScrollContainer(h, {
      minWidth: 760,
      maxHeight: 400,
      children: VirtualList(h, {
        props: {
          count: data.length,
          itemSize: ROW_HEIGHT,
          overscan: 20,
          initialCount: 20,
          scrollContainer: "nearest",
          // The header row is row 1.
          firstPosition: 2,
          setSize: data.length + 1
        },
        view: (virtualList) =>
          virtualList.table(Table(h, table)).children(
            TableThead(h, { table }).children(
              TableTr(h, { table }).children(
                TableTh(h, { table, w: 50 }).children("#"),
                TableTh(h, { table }).children("Name"),
                TableTh(h, { table, w: 220 }).children("Email"),
                TableTh(h, { table }).children("Company"),
                TableTh(h, { table }).children("City")
              )
            ),
            virtualList.list(TableTbody(h, { table })).children(
              virtualList.items.map((index) => {
                const row = data[index]!
                return virtualList.item({ element: TableTr(h, { table }).key(String(row.id)), index }).children(
                  TableTd(h, { table }).children(String(row.id)),
                  TableTd(h, { table }).children(row.name),
                  TableTd(h, { table }).children(row.email),
                  TableTd(h, { table }).children(row.company),
                  TableTd(h, { table }).children(row.city)
                )
              })
            )
          )
      })
    })
  }
})

export const meta = { defaultExpanded: false }
