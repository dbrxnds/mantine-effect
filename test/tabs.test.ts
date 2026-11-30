import { Tabs as MTabs } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { Tabs, type TabsOptions } from "../src/components/Tabs.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/**
 * Parity with attributes only one side writes removed. The kit's Tabs adds
 * `data-activation-direction` everywhere, `aria-disabled` on a disabled tab
 * (Mantine's native `disabled`), and on panels `tabindex`, `data-index`,
 * `hidden`, `inert` and `data-hidden`. None of them is read by Mantine's CSS.
 */
const drop = (node: NormalNode, attr: string): boolean =>
  attr === "data-activation-direction" ||
  (node.attrs.role === "tab" && (attr === "aria-disabled" || attr === "disabled")) ||
  (node.attrs.role === "tabpanel" && ["tabindex", "data-index", "hidden", "inert", "data-hidden"].includes(attr))

const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
  nodes.map((node) =>
    typeof node === "string" ? node : {
      tag: node.tag,
      attrs: Object.fromEntries(Object.entries(node.attrs).filter(([attr]) => !drop(node, attr))),
      children: strip(node.children)
    }
  )

const expectTabsParity = (port: (h: Html.H<never>) => unknown, mantine: ReactElement) =>
  Effect.map(renderEffect(port as any), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(strip(normalizeEffect(portHtml)), strip(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

type Case = {
  readonly root?: Record<string, unknown>
  readonly list?: Record<string, unknown>
  readonly tabs?: ReadonlyArray<Record<string, unknown> & { value: string; label?: string }>
  readonly panels?: ReadonlyArray<Record<string, unknown> & { value: string }>
}

const defaultTabs = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C", disabled: true }
]

const both = (c: Case) => {
  const tabs = c.tabs ?? defaultTabs
  const panels = c.panels ?? tabs.map(({ value }) => ({ value }))
  const root = { value: "a", ...c.root }
  return [
    (h: Html.H<never>) =>
      Tabs(h, {
        ...(root as any),
        tabs: tabs.map(({ value, disabled }) => ({ value, disabled: disabled as boolean | undefined })),
        view: (parts) => [
          parts.list((c.list ?? {}) as any).children(
            ...tabs.map(({ label, disabled: _, ...tab }) =>
              label === undefined ? parts.tab(tab as any) : parts.tab(tab as any).children(label)
            )
          ),
          ...panels.map((panel) => parts.panel(panel as any).children(`Panel ${panel.value}`))
        ]
      } as TabsOptions<never>),
    m(
      MTabs,
      root,
      m(MTabs.List, c.list ?? {}, ...tabs.map(({ label, ...tab }) => m(MTabs.Tab, { key: tab.value, ...tab }, label))),
      ...panels.map((panel) => m(MTabs.Panel, { key: panel.value, ...panel }, `Panel ${panel.value}`))
    )
  ] as const
}

describe("Tabs parity", () => {
  const cases: ReadonlyArray<[string, Case]> = [
    ["default", {}],
    ["outline teal grow", { root: { variant: "outline", color: "teal" }, list: { grow: true } }],
    ["pills radius autoContrast", { root: { variant: "pills", radius: "xl", color: "yellow.2", autoContrast: true } }],
    ["vertical right", { root: { orientation: "vertical", placement: "right" } }],
    ["inverted, justify", { root: { inverted: true }, list: { justify: "center" } }],
    ["keepMounted false", { root: { keepMounted: false } }],
    ["second tab active", { root: { value: "b" } }],
    ["style props", { root: { mt: "md", className: "extra", style: { color: "red" } } }],
    ["sections and tab color", {
      tabs: [
        { value: "a", label: "A", leftSection: "L", rightSection: "R", color: "red" },
        { value: "b", rightSection: "only" }
      ]
    }],
    ["panel keepMounted override", { root: { keepMounted: false }, panels: [{ value: "a" }, { value: "b", keepMounted: true }, { value: "c" }] }]
  ]
  for (const [name, c] of cases) {
    it.effect(name, () => {
      const [port, mantine] = both(c)
      return expectTabsParity(port, mantine)
    })
  }
})

const HarnessMessage = UiSchema.TaggedEnum({ SelectedTab: { value: Schema.NullOr(Schema.String) } })

const makeHarness = (options: { readonly allowTabDeactivation?: boolean }) =>
  Html.component({
    name: "TabsHarness",
    model: Schema.Struct({ tab: Schema.NullOr(Schema.String), log: Schema.Array(Schema.NullOr(Schema.String)) }),
    message: HarnessMessage
  }).make({
    init: () => ({ tab: "a", log: [] }),
    update: {
      SelectedTab: ($, { value }) => $.evolve({ tab: value, log: (log) => [...log, value] })
    },
    view: (h, model) =>
      h.div.children(
        h.output.attr("aria-label", "log").children(model.log.map(String).join(",")),
        Tabs(h, {
          value: model.tab,
          onChange: (value) => HarnessMessage.SelectedTab({ value }),
          tabs: [{ value: "a" }, { value: "b" }, { value: "c", disabled: true }],
          allowTabDeactivation: options.allowTabDeactivation,
          view: (tabs) => [
            tabs.list().children(
              tabs.tab({ value: "a" }).children("Alpha"),
              tabs.tab({ value: "b" }).children("Beta"),
              tabs.tab({ value: "c" }).children("Gamma")
            ),
            tabs.panel({ value: "a" }).children("Alpha panel"),
            tabs.panel({ value: "b" }).children("Beta panel"),
            tabs.panel({ value: "c" }).children("Gamma panel")
          ]
        })
      )
  })

const tab = (name: string) => HtmlLocator.role("tab", { name })
const log = HtmlLocator.role("status")

it.layer(TestHost.layer(), { buildPerTest: true })("Tabs behaviour", (it) => {
  it.effect("clicking a tab sends the caller's message with its value", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness({}), {})
      yield* play.expect(tab("Alpha")).toHaveAttribute("aria-selected", "true")
      yield* play.click(tab("Beta"))
      yield* play.expect(log).toHaveText("b")
      yield* play.expect(tab("Beta")).toHaveAttribute("data-active", "")
      yield* play.expect(tab("Alpha")).toHaveAttribute("aria-selected", "false")
    }))

  it.effect("a disabled tab and the active tab send nothing", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness({}), {})
      yield* play.click(tab("Gamma"))
      yield* play.click(tab("Alpha"))
      yield* play.expect(log).toHaveText("")
    }))

  it.effect("allowTabDeactivation: clicking the active tab sends null", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness({ allowTabDeactivation: true }), {})
      yield* play.click(tab("Alpha"))
      yield* play.expect(log).toHaveText("null")
    }))
})
