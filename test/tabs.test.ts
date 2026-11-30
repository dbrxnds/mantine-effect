import { Tabs as MTabs } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import { Window } from "happy-dom"
import { HandleScopedKeys, Tabs, type TabsOptions } from "../src/components/Tabs.ts"
import { expectParity, m, renderEffect } from "./parity.ts"

/** Runs a mount's body on a node, as the browser host would (`run` isn't in the published type). */
const runMount = (
  mount: unknown,
  node: unknown,
  args: unknown,
  send: (message: any) => Effect.Effect<void> = () => Effect.void,
  changes: Stream.Stream<any> = Stream.make(args)
): Effect.Effect<void> =>
  (mount as {
    readonly run: (
      node: unknown,
      args: unknown,
      changes: Stream.Stream<any>,
      send: (message: unknown) => Effect.Effect<void>
    ) => Effect.Effect<void>
  }).run(node, args, changes, send)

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
        view: (parts) => [
          parts.list((c.list ?? {}) as any).children(
            ...tabs.map(({ label, ...tab }) =>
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
  // Inactive panels compare in `display-none` mode: React leaves hidden
  // `<Activity>` content out of server HTML (see the declared divergences).
  const kept = { keepMountedMode: "display-none" }
  const cases: ReadonlyArray<[string, Case]> = [
    ["default", { root: kept }],
    ["outline teal grow", { root: { ...kept, variant: "outline", color: "teal" }, list: { grow: true } }],
    ["pills radius autoContrast", { root: { ...kept, variant: "pills", radius: "xl", color: "yellow.2", autoContrast: true } }],
    ["vertical right", { root: { ...kept, orientation: "vertical", placement: "right" } }],
    ["vertical left inverted", { root: { ...kept, orientation: "vertical", inverted: true } }],
    ["inverted, justify", { root: { ...kept, inverted: true }, list: { justify: "center" } }],
    ["keepMounted false", { root: { keepMounted: false } }],
    ["second tab active", { root: { ...kept, value: "b" } }],
    ["no active tab: every tab in the Tab order", { root: { ...kept, value: null } }],
    ["allowTabDeactivation, loop false, activateTabWithKeyboard false", {
      root: { ...kept, allowTabDeactivation: true, loop: false, activateTabWithKeyboard: false }
    }],
    ["style props, id, responsive", { root: { ...kept, mt: "md", p: { base: 4, sm: 8 }, className: "extra", style: { color: "red" }, id: "t" } }],
    ["unstyled", { root: { ...kept, unstyled: true } }],
    ["sections, tab color, tabIndex, tab className", {
      root: kept,
      tabs: [
        { value: "a", label: "A", leftSection: "L", rightSection: "R", color: "red", className: "tab-a" },
        { value: "b", rightSection: "only", tabIndex: 3 }
      ]
    }],
    ["panel keepMounted override, panel className", {
      root: { keepMounted: false, keepMountedMode: "display-none" },
      panels: [{ value: "a", className: "pa" }, { value: "b", keepMounted: true }, { value: "c" }]
    }],
    ["list and panel mods", { root: kept, list: { mod: { x: 1 }, className: "l" }, panels: [{ value: "a", mod: "p" }] }]
  ]
  for (const [name, c] of cases) {
    it.effect(name, () => {
      const [port, mantine] = both(c)
      return expectParity(port, mantine)
    })
  }

  it.effect("activity mode keeps an inactive panel's content in its hidden panel", () =>
    Effect.gen(function*() {
      const [port] = both({})
      const html = yield* renderEffect(port)
      assert.match(html, /display:none[^>]*>Panel b</)
    }))
})

// ---------------------------------------------------------------------------
// Keyboard: Mantine's scoped keydown handler, on a DOM
// ---------------------------------------------------------------------------

const keyboardFixture = (root: Record<string, unknown>, tabs = defaultTabs) =>
  Effect.gen(function*() {
    const [port] = both({ root: { keepMountedMode: "display-none", ...root }, tabs })
    const html = yield* renderEffect(port)
    const window = new Window()
    const document = window.document
    document.body.innerHTML = html
    const list = document.querySelector("[role=tablist]") as unknown as HTMLElement
    const tab = (name: string) =>
      Array.from(document.querySelectorAll("[role=tab]")).find((t) => t.textContent === name) as unknown as HTMLElement
    const clicks: Array<string> = []
    for (const t of Array.from(document.querySelectorAll("[role=tab]"))) {
      t.addEventListener("click", () => clicks.push(t.textContent ?? ""))
    }
    const args = {
      siblingSelector: "[role=\"tab\"]",
      parentSelector: "[role=\"tablist\"]",
      activateOnFocus: root.activateTabWithKeyboard !== false,
      loop: root.loop !== false,
      orientation: (root.orientation ?? "horizontal") as "horizontal" | "vertical",
      dir: (root.dir ?? "ltr") as "ltr" | "rtl"
    }
    yield* Effect.forkScoped(runMount(HandleScopedKeys(args), list, args))
    yield* Effect.yieldNow
    const press = (from: string, key: string) => {
      const event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
      tab(from).dispatchEvent(event as any)
      return event.defaultPrevented
    }
    const focused = () => (document.activeElement as unknown as HTMLElement | null)?.textContent
    return { press, focused, clicks }
  })

describe("Tabs keyboard (HandleScopedKeys)", () => {
  it.live("arrows skip disabled tabs, wrap with loop, and click with activateTabWithKeyboard", () =>
    Effect.gen(function*() {
      const k = yield* keyboardFixture({}, [
        { value: "a", label: "A" },
        { value: "b", label: "B", disabled: true } as any,
        { value: "c", label: "C" }
      ])
      assert.isTrue(k.press("A", "ArrowRight"))
      assert.strictEqual(k.focused(), "C")
      k.press("C", "ArrowRight")
      assert.strictEqual(k.focused(), "A")
      k.press("A", "ArrowLeft")
      assert.strictEqual(k.focused(), "C")
      assert.deepStrictEqual(k.clicks, ["C", "A", "C"])
      // Vertical keys do nothing in a horizontal list, and aren't cancelled.
      assert.isFalse(k.press("C", "ArrowDown"))
      k.press("C", "Home")
      assert.strictEqual(k.focused(), "A")
      k.press("A", "End")
      assert.strictEqual(k.focused(), "C")
      // Home/End don't click the selected tab (A is selected).
      assert.deepStrictEqual(k.clicks, ["C", "A", "C", "C"])
    }).pipe(Effect.scoped))

  it.live("loop false stops at the ends; activateTabWithKeyboard false only focuses", () =>
    Effect.gen(function*() {
      const k = yield* keyboardFixture({ loop: false, activateTabWithKeyboard: false })
      k.press("A", "ArrowLeft")
      assert.strictEqual(k.focused(), "A")
      k.press("A", "ArrowRight")
      assert.strictEqual(k.focused(), "B")
      // C is disabled: B is the last enabled tab.
      k.press("B", "ArrowRight")
      assert.strictEqual(k.focused(), "B")
      assert.deepStrictEqual(k.clicks, [])
    }).pipe(Effect.scoped))

  it.live("vertical lists use Up and Down; rtl swaps Left and Right", () =>
    Effect.gen(function*() {
      const vertical = yield* keyboardFixture({ orientation: "vertical" })
      assert.isFalse(vertical.press("A", "ArrowRight"))
      vertical.press("A", "ArrowDown")
      assert.strictEqual(vertical.focused(), "B")
      vertical.press("B", "ArrowUp")
      assert.strictEqual(vertical.focused(), "A")
      const rtl = yield* keyboardFixture({ dir: "rtl" })
      rtl.press("A", "ArrowLeft")
      assert.strictEqual(rtl.focused(), "B")
      rtl.press("B", "ArrowRight")
      assert.strictEqual(rtl.focused(), "A")
    }).pipe(Effect.scoped))
})

// ---------------------------------------------------------------------------
// Behaviour in a running tree
// ---------------------------------------------------------------------------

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
          allowTabDeactivation: options.allowTabDeactivation,
          view: (tabs) => [
            tabs.list().children(
              tabs.tab({ value: "a" }).children("Alpha"),
              tabs.tab({ value: "b" }).children("Beta"),
              tabs.tab({ value: "c", disabled: true }).children("Gamma")
            ),
            tabs.panel({ value: "a" }).children("Alpha panel"),
            tabs.panel({ value: "b" }).children("Beta panel")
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
      yield* play.expect(tab("Alpha")).toHaveAttributes({ "aria-selected": "true", tabindex: "0" })
      yield* play.expect(tab("Beta")).toHaveAttribute("tabindex", "-1")
      yield* play.click(tab("Beta"))
      yield* play.expect(log).toHaveText("b")
      yield* play.expect(tab("Beta")).toHaveAttributes({ "data-active": "true", tabindex: "0" })
      yield* play.expect(tab("Alpha")).toHaveAttribute("aria-selected", "false")
      // Mantine sends onChange for the active tab too.
      yield* play.click(tab("Beta"))
      yield* play.expect(log).toHaveText("b,b")
    }))

  it.effect("a disabled tab is natively disabled", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness({}), {})
      yield* play.expect(tab("Gamma")).toHaveAttributes({ disabled: "", "data-disabled": "true" })
    }))

  it.effect("allowTabDeactivation: clicking the active tab sends null", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness({ allowTabDeactivation: true }), {})
      yield* play.click(tab("Alpha"))
      yield* play.expect(log).toHaveText("null")
      // With no active tab every tab is in the Tab order.
      yield* play.expect(tab("Beta")).toHaveAttribute("tabindex", "0")
    }))

  it.effect("in the browser, tabs point at their drawn panels", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness({}), {})
      yield* play.expect(tab("Alpha")).toHaveAttribute("aria-controls", /-panel-a$/)
      yield* play.expect(tab("Beta")).toHaveAttribute("aria-controls", /-panel-b$/)
      // Gamma has no panel.
      yield* play.expect(tab("Gamma")).toHaveAttribute("aria-controls", false)
    }))
})
