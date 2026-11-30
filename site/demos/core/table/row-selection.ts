import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Checkbox, Table, TableTbody, TableTd, TableTh, TableThead, TableTr } from "mantine-effect"

const elements = [
  { position: 6, mass: 12.011, symbol: "C", name: "Carbon" },
  { position: 7, mass: 14.007, symbol: "N", name: "Nitrogen" },
  { position: 39, mass: 88.906, symbol: "Y", name: "Yttrium" },
  { position: 56, mass: 137.33, symbol: "Ba", name: "Barium" },
  { position: 58, mass: 140.12, symbol: "Ce", name: "Cerium" }
]

const Msg = UiSchema.TaggedEnum({ ToggledRow: { position: Schema.Number, checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "TableRowSelectionDemo",
  model: Schema.Struct({ selectedRows: Schema.Array(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ selectedRows: [] }),
  update: ($, message) =>
    Msg.match(message, {
      ToggledRow: ({ position, checked }) =>
        $.evolve({
          selectedRows: (selectedRows) =>
            checked ? [...selectedRows, position] : selectedRows.filter((selected) => selected !== position)
        })
    }),
  view: (h, { selectedRows }) => {
    const rows = elements.map((element) =>
      TableTr(h, {
        bg: selectedRows.includes(element.position) ? "var(--mantine-color-blue-light)" : undefined
      }).key(element.name).children(
        TableTd(h).children(
          Checkbox(h, {
            attributes: { input: { "aria-label": "Select row" } },
            checked: selectedRows.includes(element.position),
            onChange: (checked) => Msg.ToggledRow({ position: element.position, checked })
          })
        ),
        TableTd(h).children(String(element.position)),
        TableTd(h).children(element.name),
        TableTd(h).children(element.symbol),
        TableTd(h).children(String(element.mass))
      )
    )

    return Table(h).children(
      TableThead(h).children(
        TableTr(h).children(
          TableTh(h),
          TableTh(h).children("Element position"),
          TableTh(h).children("Element name"),
          TableTh(h).children("Symbol"),
          TableTh(h).children("Atomic mass")
        )
      ),
      TableTbody(h).children(...rows)
    )
  }
})

export const meta = { defaultExpanded: false }
