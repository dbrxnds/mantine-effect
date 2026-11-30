import { Accordion as MAccordion } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import { Window } from "happy-dom"
import { Accordion, type AccordionOptions } from "../src/components/Accordion.ts"
import { HandleScopedKeys } from "../src/components/Tabs.ts"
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

type Item = {
  readonly value: string
  readonly disabled?: boolean
  readonly icon?: string
  readonly chevron?: string
  readonly itemProps?: Record<string, unknown>
  readonly controlProps?: Record<string, unknown>
  readonly panelProps?: Record<string, unknown>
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
            accordion.item({ value: item.value, ...item.itemProps }, (parts) => [
              parts.control({ icon: item.icon, chevron: item.chevron, disabled: item.disabled, ...item.controlProps })
                .children(`Control ${item.value}`),
              parts.panel(item.panelProps).children(`Panel ${item.value}`)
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
          m(
            MAccordion.Control,
            { disabled: item.disabled, icon: item.icon, chevron: item.chevron, ...item.controlProps },
            `Control ${item.value}`
          ),
          m(MAccordion.Panel, item.panelProps ?? null, `Panel ${item.value}`)
        )
      )
    )
  ] as const

describe("Accordion parity", () => {
  // Closed panels compare in `display-none` mode: React leaves hidden
  // `<Activity>` content out of server HTML (see Collapse.ts).
  const kept = { keepMountedMode: "display-none" }
  const cases: ReadonlyArray<[string, Record<string, unknown>, ReadonlyArray<Item>?]> = [
    ["closed", { ...kept, value: null }],
    ["one open", { ...kept, value: "b" }],
    ["disabled item open", { ...kept, value: "c" }],
    ["multiple, two open", { ...kept, multiple: true, value: ["a", "b"] }],
    ["keepMounted false", { value: "a", keepMounted: false }],
    ["contained, chevron left, radius, duration", {
      ...kept,
      value: null,
      variant: "contained",
      chevronPosition: "left",
      radius: "md",
      transitionDuration: 400
    }],
    ["separated, no rotation, chevron size", {
      ...kept,
      value: "a",
      variant: "separated",
      disableChevronRotation: true,
      chevronSize: 24,
      chevronIconSize: 20
    }],
    ["filled, heading order", { ...kept, value: "a", variant: "filled", order: 3 }],
    ["custom chevrons", { ...kept, value: null }, [{ value: "a", chevron: "+" }, { value: "b" }]],
    ["accordion chevron", { ...kept, value: null, chevron: "v" }],
    ["no chevron", { ...kept, value: null, chevron: null }],
    ["unstyled, loop false, disableCollapse", { ...kept, value: "a", unstyled: true, loop: false, disableCollapse: true }],
    ["style props, id and item className", { ...kept, value: null, mt: "xl", p: { base: 2, md: 4 }, className: "faq", id: "faq" }, [
      { value: "a", itemProps: { className: "first", style: { color: "red" }, mod: { kind: "x" } } }
    ]],
    ["control and panel className, style, mod; panel keepMounted", { value: "a", keepMounted: false }, [
      {
        value: "a",
        controlProps: { className: "c", style: { color: "blue" }, mod: "m" },
        panelProps: { className: "p", style: { color: "green" } }
      },
      { value: "b", panelProps: { keepMounted: true, keepMountedMode: "display-none" } }
    ]],
    ["classNames, styles", {
      ...kept,
      value: "a",
      classNames: { control: "cc", panel: "pp", content: "ct", label: "lb", chevron: "ch", item: "it" },
      styles: { label: { color: "red" }, panel: { color: "blue" } }
    }]
  ]
  for (const [name, root, list] of cases) {
    it.effect(name, () => {
      const [port, mantine] = both(root, list)
      return expectParity(port, mantine)
    })
  }

  it.effect("activity mode keeps a closed panel's content in the hidden panel", () =>
    Effect.gen(function*() {
      const [port] = both({ value: null })
      assert.match(yield* renderEffect(port), /Panel a/)
    }))
})

// ---------------------------------------------------------------------------
// Keyboard: Mantine's scoped keydown handler, on a DOM
// ---------------------------------------------------------------------------

const keyboardFixture = (loop: boolean, nested: boolean) =>
  Effect.gen(function*() {
    const html = yield* renderEffect((h) =>
      Accordion(h, {
        value: nested ? "b" : null,
        loop,
        view: (accordion) => [
          accordion.item({ value: "a" }, (item) => [item.control().children("A"), item.panel().children("a")]),
          accordion.item({ value: "b" }, (item) => [
            item.control().children("B"),
            item.panel().children(
              nested
                ? Accordion(h, {
                  key: "inner",
                  value: null,
                  view: (inner) => [
                    inner.item({ value: "x" }, (it) => [it.control().children("X"), it.panel().children("x")]),
                    inner.item({ value: "y" }, (it) => [it.control().children("Y"), it.panel().children("y")])
                  ]
                })
                : "b"
            )
          ]),
          accordion.item({ value: "c" }, (item) => [item.control({ disabled: true }).children("C"), item.panel()]),
          accordion.item({ value: "d" }, (item) => [item.control().children("D"), item.panel().children("d")])
        ]
      })
    )
    const window = new Window()
    const document = window.document
    document.body.innerHTML = html
    const args = {
      siblingSelector: "[data-accordion-control]",
      parentSelector: "[data-accordion]",
      activateOnFocus: false,
      loop,
      orientation: "vertical" as const,
      dir: "rtl" as const
    }
    for (const root of Array.from(document.querySelectorAll("[data-accordion]"))) {
      yield* Effect.forkScoped(runMount(HandleScopedKeys(args), root, args))
    }
    yield* Effect.yieldNow
    const control = (name: string) =>
      Array.from(document.querySelectorAll("[data-accordion-control]")).find((c) => c.textContent === name)!
    const press = (from: string, key: string) => {
      const event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
      control(from).dispatchEvent(event)
      return event.defaultPrevented
    }
    const focused = () => document.activeElement?.textContent
    return { press, focused }
  })

describe("Accordion keyboard (HandleScopedKeys)", () => {
  it.live("Up and Down move between enabled controls and wrap; Home and End", () =>
    Effect.gen(function*() {
      const k = yield* keyboardFixture(true, false)
      assert.isTrue(k.press("A", "ArrowDown"))
      assert.strictEqual(k.focused(), "B")
      k.press("B", "ArrowDown")
      assert.strictEqual(k.focused(), "D")
      k.press("D", "ArrowDown")
      assert.strictEqual(k.focused(), "A")
      k.press("A", "ArrowUp")
      assert.strictEqual(k.focused(), "D")
      k.press("D", "Home")
      assert.strictEqual(k.focused(), "A")
      k.press("A", "End")
      assert.strictEqual(k.focused(), "D")
      assert.isFalse(k.press("D", "ArrowRight"))
    }).pipe(Effect.scoped))

  it.live("loop false stops at the ends", () =>
    Effect.gen(function*() {
      const k = yield* keyboardFixture(false, false)
      k.press("D", "ArrowDown")
      assert.strictEqual(k.focused(), "D")
      k.press("A", "ArrowUp")
      assert.strictEqual(k.focused(), "A")
    }).pipe(Effect.scoped))

  it.live("a nested accordion moves among its own controls only", () =>
    Effect.gen(function*() {
      const k = yield* keyboardFixture(true, true)
      k.press("X", "ArrowDown")
      assert.strictEqual(k.focused(), "Y")
      k.press("Y", "ArrowDown")
      assert.strictEqual(k.focused(), "X")
      k.press("B", "ArrowDown")
      assert.strictEqual(k.focused(), "D")
    }).pipe(Effect.scoped))
})

// ---------------------------------------------------------------------------
// Behaviour in a running tree
// ---------------------------------------------------------------------------

const HarnessMessage = UiSchema.TaggedEnum({
  ToggledSingle: { value: Schema.NullOr(Schema.String) },
  ToggledMultiple: { value: Schema.Array(Schema.String) },
  ToggledLocked: { value: Schema.NullOr(Schema.String) }
})

const Harness = Html.component({
  name: "AccordionHarness",
  model: Schema.Struct({
    single: Schema.NullOr(Schema.String),
    multiple: Schema.Array(Schema.String),
    locked: Schema.NullOr(Schema.String),
    log: Schema.String
  }),
  message: HarnessMessage
}).make({
  init: () => ({ single: null, multiple: [], locked: "one", log: "" }),
  update: {
    ToggledSingle: ($, { value }) => $.evolve({ single: value, log: (log) => `${log}single:${value};` }),
    ToggledMultiple: ($, { value }) => $.evolve({ multiple: value, log: (log) => `${log}multiple:${value.join(",")};` }),
    ToggledLocked: ($, { value }) => $.evolve({ locked: value, log: (log) => `${log}locked:${value};` })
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
            accordion.item({ value }, (item) => [
              item.control({ disabled: value === "off" }).children(`Single ${value}`),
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
      }),
      Accordion(h, {
        key: "locked",
        disableCollapse: true,
        value: model.locked,
        onChange: (value) => HarnessMessage.ToggledLocked({ value }),
        view: (accordion) =>
          ["one", "two"].map((value) =>
            accordion.item({ value }, (item) => [
              item.control().children(`Locked ${value}`),
              item.panel().children(`Locked panel ${value}`)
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
      yield* play.expect(HtmlLocator.role("region", { name: "Single one" })).toHaveAttribute("aria-hidden", "false")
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

  it.effect("disableCollapse: the open item stays open", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      // The open control sends nothing: it has no click handler at all.
      yield* play.expect(control("Locked one")).toHaveAttribute("aria-expanded", "true")
      yield* play.click(control("Locked two"))
      yield* play.expect(log).toHaveText("locked:two;")
    }))

  it.effect("a disabled control is natively disabled", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.expect(control("Single off")).toHaveAttributes({ disabled: "", "data-disabled": "true" })
    }))
})
