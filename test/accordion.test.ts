import { Accordion as MAccordion } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { Accordion, type AccordionOptions } from "../src/components/Accordion.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/**
 * Parity with what only the kit writes removed: `data-orientation`,
 * `data-index`, `data-open`/`data-closed`, `data-panel-open`, `hidden`, and
 * `data-disabled` outside the control (the kit marks the whole item); in the
 * panel's style the `--collapsible-panel-*`/`--accordion-panel-*` properties
 * and `animation-name`. On an open panel the port also keeps
 * `height: var(--collapsible-panel-height)`, `overflow: hidden` and a height
 * transition (see Collapse.ts); those are removed so the rest is compared.
 */
const KIT_ATTRS = ["data-orientation", "data-index", "data-open", "data-closed", "data-panel-open", "hidden"]

const normalizeNode = (node: NormalNode | string): NormalNode | string => {
  if (typeof node === "string") return node
  const control = node.attrs["data-accordion-control"] !== undefined
  const attrs: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(node.attrs)) {
    if (KIT_ATTRS.includes(name)) continue
    if (name === "data-disabled" && !control) continue
    if (name === "style" && node.attrs.role === "region") {
      const raw = value as Record<string, string>
      const style: Record<string, string> = {}
      for (const [key, v] of Object.entries(raw)) {
        if (key.startsWith("--collapsible-panel-") || key.startsWith("--accordion-panel-") || key === "animation-name") {
          continue
        }
        if (key === "height" && v === "var(--collapsible-panel-height)") continue
        if (key === "overflow" && raw.height === "var(--collapsible-panel-height)") continue
        style[key] = key === "transition" ? v.replace(/^height [^,]+, /, "") : v
      }
      attrs.style = style
    } else attrs[name] = value
  }
  return { tag: node.tag, attrs, children: node.children.map(normalizeNode) }
}

/**
 * Renames the harness's `#n` ids again, visiting each element's id attributes
 * in name order, so the order the attributes were written in doesn't matter
 * (Mantine writes `aria-controls` before `id`, the kit after).
 */
const ID_ATTRS = ["aria-controls", "aria-labelledby", "for", "id"]
const canonicalIds = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> => {
  const ids = new Map<string, string>()
  const rename = (value: string) =>
    value.split(" ").map((id) => {
      if (!ids.has(id)) ids.set(id, `@${ids.size}`)
      return ids.get(id)!
    }).join(" ")
  const visit = (node: NormalNode | string): NormalNode | string => {
    if (typeof node === "string") return node
    const attrs = { ...node.attrs }
    for (const name of ID_ATTRS) if (typeof attrs[name] === "string") attrs[name] = rename(attrs[name] as string)
    return { tag: node.tag, attrs, children: node.children.map(visit) }
  }
  return nodes.map(visit)
}

const expectAccordionParity = (port: (h: Html.H<never>) => unknown, mantine: ReactElement) =>
  Effect.map(renderEffect(port as any), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(
        canonicalIds(normalizeEffect(portHtml).map(normalizeNode)),
        canonicalIds(normalizeMantine(mantineHtml).map(normalizeNode))
      )
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

type Item = {
  readonly value: string
  readonly disabled?: boolean
  readonly icon?: string
  readonly chevron?: string
  readonly itemProps?: Record<string, unknown>
}

const items: ReadonlyArray<Item> = [
  { value: "a" },
  { value: "b", icon: "I" },
  { value: "c", disabled: true }
]

const both = (root: Record<string, unknown>, list: ReadonlyArray<Item> = items) =>
  [
    (h: Html.H<never>) =>
      Accordion(h, {
        ...(root as any),
        view: (accordion) =>
          list.map((item) =>
            accordion.item({ value: item.value, disabled: item.disabled, ...item.itemProps }, (parts) => [
              parts.control({ icon: item.icon, chevron: item.chevron }).children(`Control ${item.value}`),
              parts.panel().children(`Panel ${item.value}`)
            ])
          )
      } as AccordionOptions<never, boolean>),
    m(
      MAccordion,
      root,
      ...list.map((item) =>
        m(
          MAccordion.Item,
          { key: item.value, value: item.value, ...item.itemProps },
          m(MAccordion.Control, { disabled: item.disabled, icon: item.icon, chevron: item.chevron }, `Control ${item.value}`),
          m(MAccordion.Panel, null, `Panel ${item.value}`)
        )
      )
    )
  ] as const

describe("Accordion parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>, ReadonlyArray<Item>?]> = [
    ["closed", { value: null }],
    ["one open", { value: "b" }],
    ["disabled item open", { value: "c" }],
    ["multiple, two open", { multiple: true, value: ["a", "b"] }],
    ["contained, chevron left, radius, duration", {
      value: null,
      variant: "contained",
      chevronPosition: "left",
      radius: "md",
      transitionDuration: 400
    }],
    ["separated, no rotation, chevron size", { value: "a", variant: "separated", disableChevronRotation: true, chevronSize: 24, chevronIconSize: 20 }],
    ["filled, heading order", { value: "a", variant: "filled", order: 3 }],
    ["custom chevrons", { value: null }, [{ value: "a", chevron: "+" }, { value: "b" }]],
    ["no chevron", { value: null, chevron: null }],
    ["style props and item className", { value: null, mt: "xl", className: "faq", id: "faq" }, [
      { value: "a", itemProps: { className: "first", style: { color: "red" }, mod: { kind: "x" } } }
    ]]
  ]
  for (const [name, root, list] of cases) {
    it.effect(name, () => {
      const [port, mantine] = both(root, list)
      return expectAccordionParity(port, mantine)
    })
  }
})

const HarnessMessage = UiSchema.TaggedEnum({
  ToggledSingle: { value: Schema.NullOr(Schema.String) },
  ToggledMultiple: { value: Schema.Array(Schema.String) }
})

const Harness = Html.component({
  name: "AccordionHarness",
  model: Schema.Struct({ single: Schema.NullOr(Schema.String), multiple: Schema.Array(Schema.String), log: Schema.String }),
  message: HarnessMessage
}).make({
  init: () => ({ single: null, multiple: [], log: "" }),
  update: {
    ToggledSingle: ($, { value }) => $.evolve({ single: value, log: (log) => `${log}single:${value};` }),
    ToggledMultiple: ($, { value }) => $.evolve({ multiple: value, log: (log) => `${log}multiple:${value.join(",")};` })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log),
      Accordion(h, {
        key: "single",
        value: model.single,
        onChange: (value) => HarnessMessage.ToggledSingle({ value }),
        view: (accordion) =>
          ["one", "two", "off"].map((value) =>
            accordion.item({ value, disabled: value === "off" }, (item) => [
              item.control().children(`Single ${value}`),
              item.panel().children(`Single panel ${value}`)
            ])
          )
      }),
      Accordion(h, {
        key: "multiple",
        multiple: true,
        value: model.multiple,
        onChange: (value) => HarnessMessage.ToggledMultiple({ value }),
        view: (accordion) =>
          ["one", "two"].map((value) =>
            accordion.item({ value }, (item) => [
              item.control().children(`Multiple ${value}`),
              item.panel().children(`Multiple panel ${value}`)
            ])
          )
      })
    )
})

const control = (name: string) => HtmlLocator.role("button", { name })
const log = HtmlLocator.role("status")

it.layer(TestHost.layer(), { buildPerTest: true })("Accordion behaviour", (it) => {
  it.effect("single: clicking a control sends its value, again sends null", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.click(control("Single one"))
      yield* play.expect(log).toHaveText("single:one;")
      yield* play.expect(control("Single one")).toHaveAttributes({ "aria-expanded": "true", "data-active": "true" })
      yield* play.click(control("Single two"))
      yield* play.expect(log).toHaveText("single:one;single:two;")
      yield* play.expect(control("Single one")).toHaveAttribute("aria-expanded", "false")
      yield* play.click(control("Single two"))
      yield* play.expect(log).toHaveText("single:one;single:two;single:null;")
    }))

  it.effect("multiple: clicking adds and removes values", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.click(control("Multiple one"))
      yield* play.click(control("Multiple two"))
      yield* play.click(control("Multiple one"))
      yield* play.expect(log).toHaveText("multiple:one;multiple:one,two;multiple:two;")
      yield* play.expect(control("Multiple two")).toHaveAttribute("aria-expanded", "true")
    }))

  it.effect("a disabled item's control is natively disabled", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.expect(control("Single off")).toHaveAttributes({ disabled: "", "data-disabled": "" })
    }))
})
