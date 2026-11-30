import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  ActionBar,
  ActionBarCloseButton,
  ActionBarDivider,
  Button,
  Checkbox,
  Table,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text
} from "mantine-effect"

const elements = [
  { position: 6, mass: 12.011, symbol: "C", name: "Carbon" },
  { position: 7, mass: 14.007, symbol: "N", name: "Nitrogen" },
  { position: 39, mass: 88.906, symbol: "Y", name: "Yttrium" },
  { position: 56, mass: 137.33, symbol: "Ba", name: "Barium" },
  { position: 58, mass: 140.12, symbol: "Ce", name: "Cerium" }
]

const Msg = UiSchema.TaggedEnum({
  ToggledRow: { position: Schema.Number },
  ToggledAll: {},
  ClearedSelection: {}
})

export const Demo = Html.component({
  name: "ActionBarUsageDemo",
  model: Schema.Struct({ selection: Schema.Array(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ selection: [] }),
  update: {
    ToggledRow: ($, { position }) =>
      $.evolve({
        selection: (current) =>
          current.includes(position) ? current.filter((item) => item !== position) : [...current, position]
      }),
    ToggledAll: ($) =>
      $.evolve({
        selection: (current) =>
          current.length === elements.length ? [] : elements.map((element) => element.position)
      }),
    ClearedSelection: ($) => $.evolve({ selection: [] })
  },
  view: (h, { selection }) => {
    const rows = elements.map((element) =>
      TableTr(h, {
        bg: selection.includes(element.position) ? "var(--mantine-color-blue-light)" : undefined
      }).children(
        TableTd(h).children(
          Checkbox(h, {
            attributes: { input: { "aria-label": "Select row" } },
            checked: selection.includes(element.position),
            onChange: () => Msg.ToggledRow({ position: element.position })
          })
        ),
        TableTd(h).children(String(element.position)),
        TableTd(h).children(element.name),
        TableTd(h).children(element.symbol),
        TableTd(h).children(String(element.mass))
      )
    )

    return h.div.children(
      Table(h).children(
        TableThead(h).children(
          TableTr(h).children(
            TableTh(h).children(
              Checkbox(h, {
                attributes: { input: { "aria-label": "Select all" } },
                checked: selection.length === elements.length,
                indeterminate: selection.length > 0 && selection.length !== elements.length,
                onChange: () => Msg.ToggledAll()
              })
            ),
            TableTh(h).children("Element position"),
            TableTh(h).children("Element name"),
            TableTh(h).children("Symbol"),
            TableTh(h).children("Atomic mass")
          )
        ),
        TableTbody(h).children(rows)
      ),
      ActionBar(h, {
        opened: selection.length > 0,
        onClose: Msg.ClearedSelection(),
        children: (actionBar) => [
          Text(h, { size: "sm" }).children(`${selection.length} selected`),
          ActionBarDivider(h, { actionBar }),
          Button(h, { variant: "default", size: "compact-sm" }).children("Delete"),
          Button(h, { variant: "default", size: "compact-sm" }).children("Move"),
          Button(h, { variant: "default", size: "compact-sm" }).children("Archive"),
          ActionBarCloseButton(h, { actionBar })
        ]
      })
    )
  }
})
