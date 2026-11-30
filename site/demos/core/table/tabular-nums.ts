import { NumberFormatter, Table, TableTbody, TableTd, TableTh, TableThead, TableTr } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const data = [
  { product: "Apples", unitsSold: 2214411234 },
  { product: "Oranges", unitsSold: 9983812411 },
  { product: "Bananas", unitsSold: 1234567890 },
  { product: "Pineapples", unitsSold: 9948810000 },
  { product: "Pears", unitsSold: 9933771111 }
]

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Table(h, props).children(
      TableThead(h).children(
        TableTr(h).children(TableTh(h).children("Product"), TableTh(h).children("Units sold"))
      ),
      TableTbody(h).children(
        ...data.map((item) =>
          TableTr(h).key(item.product).children(
            TableTd(h).children(item.product),
            TableTd(h).children(NumberFormatter(h, { value: item.unitsSold, thousandSeparator: true }))
          )
        )
      )
    ),
  code: `
import { NumberFormatter, Table, TableTbody, TableTd, TableTh, TableThead, TableTr } from "mantine-effect"

const data = [
  { product: "Apples", unitsSold: 2214411234 },
  { product: "Oranges", unitsSold: 9983812411 },
  { product: "Bananas", unitsSold: 1234567890 },
  { product: "Pineapples", unitsSold: 9948810000 },
  { product: "Pears", unitsSold: 9933771111 }
]

const view = (h) => {
  const rows = data.map((item) =>
    TableTr(h).key(item.product).children(
      TableTd(h).children(item.product),
      TableTd(h).children(NumberFormatter(h, { value: item.unitsSold, thousandSeparator: true }))
    )
  )

  return Table(h, {{props}}).children(
    TableThead(h).children(
      TableTr(h).children(TableTh(h).children("Product"), TableTh(h).children("Units sold"))
    ),
    TableTbody(h).children(...rows)
  )
}
`,
  controls: [{ type: "boolean", prop: "tabularNums", initialValue: true, libraryValue: false }]
}
