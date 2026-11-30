import { TableOfContents as MTableOfContents } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import { Window } from "happy-dom"
import {
  getActiveElement,
  SpyOnHeadings,
  TableOfContents,
  type TableOfContentsOptions,
  TableOfContentsSpyMessage
} from "../src/components/TableOfContents.ts"
import { expectParity, m } from "./parity.ts"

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

const initialData = [
  { depth: 1, value: "Intro", id: "intro" },
  { depth: 2, value: "Usage", id: "usage" },
  { depth: 3, value: "Details" }
]

const parity = (props: Record<string, unknown>) =>
  expectParity(
    (h) => TableOfContents(h, { initialData, ...props } as TableOfContentsOptions<never>),
    m(MTableOfContents, { initialData, ...props })
  )

describe("TableOfContents parity (server render: initialData)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["filled teal, size, radius", { variant: "filled", color: "teal", size: "lg", radius: "md" }],
    ["light, autoContrast", { variant: "light", color: "yellow.2", autoContrast: true }],
    ["none", { variant: "none" }],
    ["depthOffset, minDepthToOffset", { depthOffset: 30, minDepthToOffset: 2 }],
    ["numeric size, style props, className, responsive", { size: 18, mt: "md", px: { base: 1, md: 3 }, className: "toc" }],
    ["classNames and styles", { classNames: { control: "c" }, styles: { root: { padding: "1px" }, control: { color: "red" } } }],
    ["unstyled", { unstyled: true, variant: "filled" }],
    ["no initialData", { initialData: undefined }]
  ]
  for (const [name, props] of cases) it.effect(name, () => parity(props))

  it.effect("getControlProps: a link per control, with its own class and style", () =>
    expectParity(
      (h) =>
        TableOfContents(h, {
          initialData,
          getControlProps: ({ data }) => ({
            component: "a",
            attrs: { href: `#${data.id ?? ""}` },
            className: "ctl",
            style: { color: "red" },
            children: `${data.value}!`
          })
        }),
      m(MTableOfContents, {
        initialData,
        getControlProps: ({ data }: any) => ({
          component: "a",
          href: `#${data.id ?? ""}`,
          className: "ctl",
          style: { color: "red" },
          children: `${data.value}!`
        })
      })
    ))
})

describe("getActiveElement (useScrollSpy)", () => {
  it("picks the heading whose top is nearest the offset", () => {
    assert.strictEqual(getActiveElement([], 0), -1)
    assert.strictEqual(getActiveElement([-300, -20, 400], 0), 1)
    assert.strictEqual(getActiveElement([-300, -20, 400], 350), 2)
    assert.strictEqual(getActiveElement([10, 10], 0), 1)
  })
})

// ---------------------------------------------------------------------------
// The mount, on a DOM
// ---------------------------------------------------------------------------

describe("SpyOnHeadings mount", () => {
  it.live("finds the headings, reports the active one on scroll, scrolls a heading into view on click", () =>
    Effect.gen(function*() {
      const window = new Window()
      const document = window.document
      document.body.innerHTML =
        `<div id="toc"><button>a</button><button>b</button></div><h1 id="a">Alpha</h1><h2 data-x="1">Beta</h2><h4>ignored</h4>`
      const tops: Record<string, number> = { Alpha: -200, Beta: 40 }
      const scrolled: Array<unknown> = []
      for (const heading of Array.from(document.querySelectorAll("h1, h2"))) {
        ;(heading as any).getBoundingClientRect = () => ({ y: tops[heading.textContent ?? ""] })
        ;(heading as any).scrollIntoView = (options: unknown) => scrolled.push([heading.textContent, options])
      }
      const root = document.getElementById("toc")!
      const sent: Array<unknown> = []
      const args = {
        selector: "h1, h2",
        offset: 0,
        scrollHost: null,
        reinitialize: "",
        scrollIntoView: [null, { behavior: "smooth" as const }]
      }
      yield* Effect.forkScoped(
        runMount(SpyOnHeadings(args), root, args, (message) => Effect.sync(() => sent.push(message)))
      )
      yield* Effect.sleep("10 millis")
      assert.deepStrictEqual(sent, [
        TableOfContentsSpyMessage.FoundHeadings({
          headings: [
            { tagName: "H1", id: "a", textContent: "Alpha", attributes: { id: "a" } },
            { tagName: "H2", id: "", textContent: "Beta", attributes: { "data-x": "1" } }
          ],
          active: 1
        })
      ])
      tops.Alpha = 5
      window.dispatchEvent(new window.Event("scroll"))
      yield* Effect.sleep("10 millis")
      assert.deepStrictEqual(sent[1], TableOfContentsSpyMessage.ScrolledHost({ active: 0 }))
      ;(root.children[0] as any).click()
      ;(root.children[1] as any).click()
      assert.deepStrictEqual(scrolled, [["Beta", { behavior: "smooth" }]])
    }).pipe(Effect.scoped))
})

// ---------------------------------------------------------------------------
// Behaviour in a running tree
// ---------------------------------------------------------------------------

const HarnessMessage = UiSchema.TaggedEnum({ ClickedControl: { value: Schema.String } })

const Harness = Html.component({
  name: "TocHarness",
  model: Schema.Struct({ log: Schema.Array(Schema.String) }),
  message: HarnessMessage
}).make({
  init: () => ({ log: [] }),
  update: { ClickedControl: ($, { value }) => $.evolve({ log: (log) => [...log, value] }) },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log.join(",")),
      TableOfContents(h, {
        initialData: [{ depth: 1, value: "Loading" }],
        minDepthToOffset: 2,
        scrollSpyOptions: { getValue: (heading) => heading.textContent.toUpperCase() },
        getControlProps: ({ active, data }) => ({
          children: data.value,
          attrs: { "aria-current": active ? "true" : undefined },
          onClick: HarnessMessage.ClickedControl({ value: data.value })
        })
      })
    )
})

const headings = [
  { tagName: "H2", id: "one", textContent: "One", attributes: {} },
  { tagName: "H3", id: "", textContent: "Two", attributes: {} }
]

it.layer(TestHost.layer(), { buildPerTest: true })("TableOfContents behaviour", (it) => {
  it.effect("shows initialData, then the headings the spy found, with the active one marked", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      const root = Locator.className("mantine-TableOfContents-root")
      yield* play.expect(HtmlLocator.role("button", { name: "Loading" })).toExist()
      yield* play.mounted(root, SpyOnHeadings, TableOfContentsSpyMessage.FoundHeadings({ headings, active: 0 }))
      yield* play.expect(HtmlLocator.role("button", { name: "ONE" })).toHaveAttributes({
        "data-active": "true",
        "aria-current": "true",
        style: /--depth-offset:\s*0/
      })
      yield* play.expect(HtmlLocator.role("button", { name: "TWO" })).toHaveAttributes({
        "data-active": false,
        style: /--depth-offset:\s*1/
      })
      yield* play.mounted(root, SpyOnHeadings, TableOfContentsSpyMessage.ScrolledHost({ active: 1 }))
      yield* play.expect(HtmlLocator.role("button", { name: "TWO" })).toHaveAttribute("data-active", "true")
      yield* play.expect(HtmlLocator.role("button", { name: "ONE" })).toHaveAttribute("data-active", false)
      yield* play.click(HtmlLocator.role("button", { name: "ONE" }))
      yield* play.expect(HtmlLocator.role("status")).toHaveText("ONE")
    }))
})
