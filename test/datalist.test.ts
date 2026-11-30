import {
  DataList as MDataList,
  DataListItem as MDataListItem,
  DataListItemLabel as MDataListItemLabel,
  DataListItemValue as MDataListItemValue
} from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { DataList, DataListItem, DataListItemLabel, DataListItemValue, type DataListOptions } from "../src/components/DataList.ts"
import { expectParity, m } from "./parity.ts"

const tree = (list: DataListOptions, parts: { item?: object; label?: object; value?: object } = {}) =>
  expectParity(
    (h) =>
      DataList(h, list).children(
        DataListItem(h, { dataList: list, ...parts.item }).children(
          DataListItemLabel(h, { dataList: list, ...parts.label }).children("Name"),
          DataListItemValue(h, { dataList: list, ...parts.value }).children("Mantine")
        ),
        DataListItem(h, { dataList: list }).children(
          DataListItemLabel(h, { dataList: list }).children("Version"),
          DataListItemValue(h, { dataList: list }).children("9")
        )
      ),
    m(
      MDataList,
      list,
      m(
        MDataListItem,
        parts.item ?? null,
        m(MDataListItemLabel, parts.label ?? null, "Name"),
        m(MDataListItemValue, parts.value ?? null, "Mantine")
      ),
      m(MDataListItem, null, m(MDataListItemLabel, null, "Version"), m(MDataListItemValue, null, "9"))
    )
  )

describe("DataList parity", () => {
  const cases: ReadonlyArray<readonly [string, DataListOptions]> = [
    ["default", {}],
    ["vertical with divider", { orientation: "vertical", withDivider: true }],
    ["size, gap, numeric label width", { size: "lg", gap: "xs", labelWidth: 120 }],
    ["css size, gap and label width", { size: 18, gap: 10, labelWidth: "30%" }],
    ["variant, mod, style props", { variant: "v", mod: { tone: "info" }, mt: "md", className: "c", style: { color: "red" } }],
    ["styles api", {
      classNames: { root: "r", item: "i", itemLabel: "l", itemValue: "v" },
      styles: { item: { padding: "1px" }, itemLabel: { color: "red" } },
      attributes: { itemValue: { "data-x": "y" } }
    }],
    ["unstyled", { unstyled: true }],
    ["vars", { vars: () => ({ root: { "--data-list-gap": "3px" } }) }]
  ]
  for (const [name, list] of cases) it.effect(name, () => tree(list))

  it.effect("parts' own props", () =>
    tree({ classNames: { item: "parent" } }, {
      item: { className: "own", classNames: { item: "mine" }, mod: "x", variant: "w", p: "xs" },
      label: { style: { color: "blue" }, styles: { itemLabel: { margin: "0" } } },
      value: { mod: { y: 1 }, c: "dimmed" }
    }))
})
