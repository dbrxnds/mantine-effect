// @vitest-environment happy-dom
import { Tour as MTour } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Fiber, Layer, Schema, Stream } from "effect"
import { TestClock } from "effect/testing"
import {
  getBeaconLabel,
  getOverlayHitPath,
  isElementInView,
  nextTourStep,
  previousTourStep,
  Tour,
  TourBeacon,
  TourBody,
  TourCloseButton,
  TourNavigation,
  TourOverlay,
  TourRoot,
  TourState,
  TourStateEvents,
  TourStateMessage,
  type TourStateProps,
  TourStep,
  TourTitle,
  TourTooltip,
  TrackTourTarget,
  type TrackTourTargetArgs,
  trackTourTarget,
  type TourTargetReport,
  WaitForStepMove
} from "../src/components/Tour.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

// ---------------------------------------------------------------------------
// Parity helper
// ---------------------------------------------------------------------------

// Two things differ by delivery only:
// - the mask reference `url(#id)` holds a generated id the shared harness
//   doesn't rename (it renames `id` attributes), so both sides get one name;
// - Mantine registers the title and body in an effect, so its server HTML
//   labels the tooltip with `aria-label` and no `aria-labelledby`/
//   `aria-describedby`. The port writes the settled attributes (tested below).
const maskUrl = (html: string) => html.replace(/mask="url\(#[^)]*\)"/g, "mask=\"url(#mask)\"")
const ARIA = new Set(["aria-label", "aria-labelledby", "aria-describedby"])
const withoutTooltipAria = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
  nodes.map((node) =>
    typeof node === "string" ? node : {
      ...node,
      attrs: node.attrs.role === "dialog"
        ? Object.fromEntries(Object.entries(node.attrs).filter(([name]) => !ARIA.has(name)))
        : node.attrs,
      children: withoutTooltipAria(node.children)
    }
  )

const expectTourParity = (port: (h: Html.H<never>) => unknown, mantine: ReturnType<typeof m>) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(
        withoutTooltipAria(normalizeEffect(maskUrl(portHtml))),
        withoutTooltipAria(normalizeMantine(maskUrl(mantineHtml)))
      )
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

// ---------------------------------------------------------------------------
// Tour parity (server render, in place)
// ---------------------------------------------------------------------------

const steps = [
  { target: "#a", title: "Hello", children: "Body" },
  { target: "#b", children: "Two" },
  { title: "Centred", children: "Three", position: "center" as const }
]

const portTour = (props: Record<string, unknown>, stepList: ReadonlyArray<Record<string, unknown>> = steps) =>
(h: Html.H<never>) =>
  Tour(h, { withinPortal: false, ...props, steps: stepList.map((step) => TourStep(step as any)) } as any)

const mantineTour = (props: Record<string, unknown>, stepList: ReadonlyArray<Record<string, unknown>> = steps) =>
  m(
    MTour,
    { withinPortal: false, ...props },
    ...stepList.map(({ children, ...step }, i) => m(MTour.Step, { key: i, ...step }, children as any))
  )

describe("Tour parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>, ReadonlyArray<Record<string, unknown>>?]> = [
    ["first step: title, body, Skip and Next, focus trap", { active: true }],
    ["middle step: Back appears", { active: true, step: 1 }],
    ["last step: Close, no title", { active: true, step: 2 }],
    ["one step: first and last", { active: true }, [steps[0]!]],
    ["inactive: the empty root", { active: false }],
    ["beacon mode: beacons wait for their targets, no tooltip", { active: true, mode: "beacon" }],
    ["color, tooltipShadow, zIndex, overlayColor", {
      active: true,
      color: "red",
      tooltipShadow: "xl",
      zIndex: 5,
      overlayColor: "rgba(255, 0, 0, 0.2)"
    }],
    ["color as a CSS color", { active: true, color: "#f0f", step: 1 }],
    ["withOverlayInteraction: hit path, no focus trap", { active: true, withOverlayInteraction: true }],
    ["withOverlay false", { active: true, withOverlay: false }],
    ["a step's withOverlay overrides the tour's", { active: true, withOverlay: false }, [
      { ...steps[0], withOverlay: true },
      steps[1]!
    ]],
    ["a step without overlay", { active: true }, [{ ...steps[0], withOverlay: false }]],
    ["withCloseButton false", { active: true, withCloseButton: false }],
    ["labels", {
      active: true,
      step: 1,
      labels: { skip: "Later", back: "Previous", next: "Continue", close: "Finish", stepCounter: (a: number, b: number) => `${a}/${b}` }
    }],
    ["maxWidth", { active: true, maxWidth: 500 }],
    ["transitionProps: fade, duration, timing", {
      active: true,
      transitionProps: { transition: "fade", duration: 400, timingFunction: "linear" }
    }],
    ["transitionProps: slide-up", { active: true, transitionProps: { transition: "slide-up" } }],
    ["Styles API: classNames, styles, className, style", {
      active: true,
      className: "my-tour",
      style: { color: "red" },
      classNames: { tooltip: "tip", title: "ttl", body: "bd", navigation: "nav", stepCounter: "cnt", overlay: "ov" },
      styles: { tooltip: { background: "white" }, title: { color: "blue" }, navigationButton: { fontSize: "10px" } }
    }],
    ["unstyled", { active: true, unstyled: true }],
    ["style props on the root", { active: true, m: "md", p: 4 }]
  ]
  for (const [name, props, stepList] of cases) {
    it.effect(name, () => expectTourParity(portTour(props, stepList), mantineTour(props, stepList)))
  }

  it.effect("the port labels the tooltip by its title and body, else by the step counter", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect(portTour({ active: true }))
      const titleId = /<h3[^>]* id="([^"]+)"/.exec(html)?.[1]
      const bodyId = /class="[^"]*mantine-Tour-body"[^>]* id="([^"]+)"/.exec(html)?.[1]
      assert.isDefined(titleId)
      assert.include(html, `aria-labelledby="${titleId}"`)
      assert.include(html, `aria-describedby="${bodyId}"`)
      assert.notInclude(html, "aria-label=\"1 of 3\"")
      const maskId = /<mask id="([^"]+)"/.exec(html)?.[1]
      assert.include(html, `mask="url(#${maskId})"`)
      const last = yield* renderEffect(portTour({ active: true, step: 2 }, [steps[0]!, steps[1]!, { children: "x" }]))
      assert.include(last, "aria-label=\"3 of 3\"")
      assert.notInclude(last, "aria-labelledby")
    }))

  it.effect("withinPortal (default) puts the root in the top layer with the popover box reset", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect((h) => Tour(h, { active: true, steps: [TourStep({ title: "T" })] }))
      assert.match(html, /<div[^>]*class="m_23880f17 mantine-Tour-root"[^>]*popover="manual"/)
      assert.match(html, /style="[^"]*width:auto;height:auto;margin:0;border:0;padding:0;background:transparent/)
    }))
})

// ---------------------------------------------------------------------------
// Compound parity (Tour.Root and its parts)
// ---------------------------------------------------------------------------

const rect = { top: 10, left: 20, width: 100, height: 50 }

describe("TourRoot parity", () => {
  it.effect("overlay with a cutout, tooltip with close, title, body and navigation; a beacon waits for its target", () =>
    expectTourParity(
      (h) =>
        TourRoot(h, {
          active: true,
          withinPortal: false,
          stepsCount: 2,
          children: (tour) => [
            TourOverlay(tour, { targetRect: rect }),
            TourTooltip(tour, {
              mounted: true,
              children: [TourCloseButton(tour), TourTitle(tour).children("T"), TourBody(tour).children("B"), TourNavigation(tour)]
            }),
            TourBeacon(tour, { target: "#x" })
          ]
        }),
      m(
        MTour.Root,
        { active: true, withinPortal: false, stepsCount: 2 },
        m(MTour.Overlay, { targetRect: rect }),
        m(MTour.Tooltip, { mounted: true }, m(MTour.CloseButton), m(MTour.Title, null, "T"), m(MTour.Body, null, "B"), m(MTour.Navigation)),
        m(MTour.Beacon, { target: "#x" })
      )
    ))

  it.effect("overlay color, interaction and the root's spotlight options; last step", () =>
    expectTourParity(
      (h) =>
        TourRoot(h, {
          active: true,
          withinPortal: false,
          stepsCount: 2,
          step: 1,
          spotlightPadding: 4,
          spotlightRadius: 12,
          color: "grape",
          children: (tour) => [
            TourOverlay(tour, { targetRect: rect, color: "rgba(0, 0, 255, 0.3)", withInteraction: true }),
            TourTooltip(tour, { mounted: true, transitionProps: { transition: "pop", duration: 100 }, children: TourNavigation(tour) })
          ]
        }),
      m(
        MTour.Root,
        { active: true, withinPortal: false, stepsCount: 2, step: 1, spotlightPadding: 4, spotlightRadius: 12, color: "grape" },
        m(MTour.Overlay, { targetRect: rect, color: "rgba(0, 0, 255, 0.3)", withInteraction: true }),
        m(MTour.Tooltip, { mounted: true, transitionProps: { transition: "pop", duration: 100 } }, m(MTour.Navigation))
      )
    ))

  it.effect("withOverlay false, withCloseButton false, an unmounted tooltip", () =>
    expectTourParity(
      (h) =>
        TourRoot(h, {
          active: true,
          withinPortal: false,
          stepsCount: 1,
          withOverlay: false,
          withCloseButton: false,
          children: (tour) => [
            TourOverlay(tour, { targetRect: rect }),
            TourTooltip(tour, { mounted: true, className: "tip", style: { color: "red" }, children: TourCloseButton(tour) }),
            TourTooltip(tour, { key: "hidden", mounted: false, children: "hidden" })
          ]
        }),
      m(
        MTour.Root,
        { active: true, withinPortal: false, stepsCount: 1, withOverlay: false, withCloseButton: false },
        m(MTour.Overlay, { targetRect: rect }),
        m(MTour.Tooltip, { mounted: true, className: "tip", style: { color: "red" } }, m(MTour.CloseButton)),
        m(MTour.Tooltip, { mounted: false }, "hidden")
      )
    ))

  it.effect("inactive renders nothing", () =>
    expectTourParity(
      (h) => TourRoot(h, { active: false, withinPortal: false, stepsCount: 1, children: (tour) => TourOverlay(tour) }),
      m(MTour.Root, { active: false, withinPortal: false, stepsCount: 1 }, m(MTour.Overlay))
    ))

  it.effect("vars: zIndex, overlayColor, tooltipShadow", () =>
    expectTourParity(
      (h) =>
        TourRoot(h, {
          active: true,
          withinPortal: false,
          stepsCount: 1,
          zIndex: 300,
          overlayColor: "#000",
          tooltipShadow: "0 0 4px red",
          children: () => "x"
        }),
      m(MTour.Root, { active: true, withinPortal: false, stepsCount: 1, zIndex: 300, overlayColor: "#000", tooltipShadow: "0 0 4px red" }, "x")
    ))
})

// ---------------------------------------------------------------------------
// Pure helpers against Mantine's own
// ---------------------------------------------------------------------------

const mantineModule = (path: string): Promise<any> =>
  import(/* @vite-ignore */ `../node_modules/@mantine/core/esm/components/Tour/${path}`)

describe("helpers", () => {
  it.effect("getOverlayHitPath matches Mantine's", () =>
    Effect.promise(async () => {
      const mantine = (await mantineModule("get-overlay-hit-path.mjs")).getOverlayHitPath
      for (const [r, padding, radius] of [[null, 8, 4], [rect, 8, 4], [rect, 0, 100], [{ top: 0, left: 0, width: 4, height: 2 }, 0, 10]] as const) {
        assert.strictEqual(getOverlayHitPath(r, padding, radius), mantine(r, padding, radius))
      }
    }))

  it.effect("isElementInView matches Mantine's", () =>
    Effect.promise(async () => {
      const mantine = (await mantineModule("is-element-in-view.mjs")).isElementInView
      const element = document.createElement("div")
      document.body.appendChild(element)
      const boxes = [
        { top: 10, left: 10, width: 50, height: 20 },
        { top: -10, left: 10, width: 50, height: 20 },
        { top: 10, left: 10, width: 0, height: 0 },
        { top: 10, left: 10, width: 50, height: 100000 }
      ]
      for (const box of boxes) {
        element.getBoundingClientRect = () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height, x: box.left, y: box.top, toJSON: () => box }) as DOMRect
        assert.strictEqual(isElementInView(element), mantine(element))
      }
      element.remove()
    }))

  it("labels and step arithmetic", () => {
    assert.strictEqual(getBeaconLabel("Start tour", "Search"), "Start tour: Search")
    assert.strictEqual(getBeaconLabel("Start tour", 3), "Start tour: 3")
    assert.strictEqual(getBeaconLabel("Start tour", undefined), "Start tour")
    assert.strictEqual(nextTourStep(0, 3), 1)
    assert.isNull(nextTourStep(2, 3))
    assert.strictEqual(previousTourStep(2), 1)
    assert.isNull(previousTourStep(0))
  })
})

// ---------------------------------------------------------------------------
// The state, as a Story
// ---------------------------------------------------------------------------

const S = TourState as unknown as Parameters<typeof Story.make>[0]

const stateProps = (props: Partial<TourStateProps> = {}): TourStateProps => ({
  active: true,
  step: 0,
  stepsCount: 3,
  mode: "guided",
  targets: ["#a", "#b", null],
  withKeyboardNavigation: true,
  withScrollIntoView: true,
  closeOnEscape: true,
  closeOnOverlayClick: false,
  stepTransitionDuration: 300,
  withTransitions: true,
  overlayDuration: 200,
  tooltipTransition: { transition: "pop", duration: 200 },
  respectReducedMotion: false,
  ...props
})

describe("TourState", () => {
  it.effect("reports the open step, then the next one, and closes it eagerly on close", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps())
      s.send(TourStateMessage.ChangedOpenStep({ step: 0 }))
        .emitted(TourStateEvents.OpenedStep({ step: 0 }))
        .emitted(TourStateEvents.ActivatedStep({ step: 0 }))
      s.send(TourStateMessage.ClickedNext()).emitted(TourStateEvents.RequestedStep({ step: 1 }))
      s.send(TourStateMessage.ChangedOpenStep({ step: 1 }))
        .emitted(TourStateEvents.ClosedStep({ step: 0 }))
        .emitted(TourStateEvents.DeactivatedStep({ step: 0 }))
        .emitted(TourStateEvents.OpenedStep({ step: 1 }))
        .emitted(TourStateEvents.ActivatedStep({ step: 1 }))
      s.send(TourStateMessage.ClickedSkip())
        .emitted(TourStateEvents.ClosedStep({ step: 1 }))
        .emitted(TourStateEvents.DeactivatedStep({ step: 1 }))
        .emitted(TourStateEvents.RequestedClose())
      // The caller deactivates: nothing more to report.
      s.send(TourStateMessage.ChangedOpenStep({ step: null }))
      assert.isNull((s.model as any).reportedStep)
    }))

  it.effect("Next on the last step and the close button close; Back asks for the previous step", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps({ step: 2 }))
      s.send(TourStateMessage.ClickedBack()).emitted(TourStateEvents.RequestedStep({ step: 1 }))
      s.send(TourStateMessage.ClickedNext()).emitted(TourStateEvents.RequestedClose())
      s.send(TourStateMessage.ClickedClose()).emitted(TourStateEvents.RequestedClose())
    }))

  it.effect("keys: arrows move in guided mode, Escape closes while the tooltip shows", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps({ step: 1 }))
      s.send(TourStateMessage.PressedKey({ action: "next" })).emitted(TourStateEvents.RequestedStep({ step: 2 }))
      s.send(TourStateMessage.PressedKey({ action: "previous" })).emitted(TourStateEvents.RequestedStep({ step: 0 }))
      s.send(TourStateMessage.PressedKey({ action: "escape" })).emitted(TourStateEvents.RequestedClose())
      const last = yield* Story.make(S, stateProps({ step: 2 }))
      last.send(TourStateMessage.PressedKey({ action: "next" })).emitted(TourStateEvents.RequestedClose())
      const first = yield* Story.make(S, stateProps({ step: 0 }))
      first.send(TourStateMessage.PressedKey({ action: "previous" }))
      const off = yield* Story.make(S, stateProps({ withKeyboardNavigation: false, closeOnEscape: false }))
      off.send(TourStateMessage.PressedKey({ action: "next" })).send(TourStateMessage.PressedKey({ action: "escape" }))
      const inactive = yield* Story.make(S, stateProps({ active: false }))
      inactive.send(TourStateMessage.PressedKey({ action: "escape" }))
    }))

  it.effect("overlay clicks close only with closeOnOverlayClick", () =>
    Effect.gen(function*() {
      const off = yield* Story.make(S, stateProps())
      off.send(TourStateMessage.ClickedOverlay())
      const on = yield* Story.make(S, stateProps({ closeOnOverlayClick: true }))
      on.send(TourStateMessage.ClickedOverlay()).emitted(TourStateEvents.RequestedClose())
    }))

  it.effect("beacon mode: a beacon opens its step; navigation follows it; close returns to the beacons", () =>
    Effect.gen(function*() {
      const props = stateProps({ mode: "beacon" })
      const s = yield* Story.make(S, props)
      s.send(TourStateMessage.ClickedBeacon({ index: 1 })).emitted(TourStateEvents.RequestedStep({ step: 1 }))
      assert.strictEqual((s.model as any).beaconOpenStep, 1)
      assert.strictEqual((s.model as any).focusBeacon, 1)
      // The caller ignores onStepChange: the beacon's step still shows (Mantine's beaconOpenStep).
      s.send(TourStateMessage.ChangedOpenStep({ step: 1 }))
        .emitted(TourStateEvents.OpenedStep({ step: 1 }))
        .emitted(TourStateEvents.ActivatedStep({ step: 1 }))
      s.send(TourStateMessage.ClickedNext()).emitted(TourStateEvents.RequestedStep({ step: 2 }))
      assert.strictEqual((s.model as any).beaconOpenStep, 2)
      // Arrows don't navigate in beacon mode; Escape closes the open step.
      s.send(TourStateMessage.PressedKey({ action: "next" }))
      s.send(TourStateMessage.PressedKey({ action: "escape" }))
        .emitted(TourStateEvents.ClosedStep({ step: 1 }))
        .emitted(TourStateEvents.DeactivatedStep({ step: 1 }))
        .emitted(TourStateEvents.RequestedClose())
      assert.isNull((s.model as any).beaconOpenStep)
      s.send(TourStateMessage.FocusedBeacon())
      assert.isNull((s.model as any).focusBeacon)
    }))

  it.effect("a step change after the first frame animates the move for stepTransitionDuration", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps())
      s.send(TourStateMessage.ChangedActive({ active: true }))
        .resolve(HtmlCommand.WaitForPaint, undefined)
      assert.isTrue((s.model as any).positioned)
      s.send(TourStateMessage.ChangedOpenStep({ step: 0 }))
        .emitted(TourStateEvents.OpenedStep({ step: 0 }))
        .emitted(TourStateEvents.ActivatedStep({ step: 0 }))
      assert.isFalse((s.model as any).stepMoving)
      s.send(TourStateMessage.ChangedOpenStep({ step: 1 }))
        .emitted(TourStateEvents.ClosedStep({ step: 0 }))
        .emitted(TourStateEvents.DeactivatedStep({ step: 0 }))
        .emitted(TourStateEvents.OpenedStep({ step: 1 }))
        .emitted(TourStateEvents.ActivatedStep({ step: 1 }))
      assert.isTrue((s.model as any).stepMoving)
      assert.deepStrictEqual(s.pending[0]!.command.args, { run: 1, duration: 300 })
      s.resolve(WaitForStepMove, TourStateMessage.CompletedStepMove({ run: 1 }))
      assert.isFalse((s.model as any).stepMoving)
      // A target that had to scroll into view stops the move animation.
      s.send(TourStateMessage.ChangedOpenStep({ step: 2 }))
        .emitted(TourStateEvents.ClosedStep({ step: 1 }))
        .emitted(TourStateEvents.DeactivatedStep({ step: 1 }))
        .emitted(TourStateEvents.OpenedStep({ step: 2 }))
        .emitted(TourStateEvents.ActivatedStep({ step: 2 }))
      s.send(TourStateMessage.MeasuredTarget({ rect, viewportWidth: 1000, scrolled: true }))
      assert.isFalse((s.model as any).stepMoving)
      s.resolve(WaitForStepMove, TourStateMessage.CompletedStepMove({ run: 2 }))
      s.send(TourStateMessage.ChangedActive({ active: false }))
      assert.isFalse((s.model as any).positioned)
    }))

  it.effect("the last target is kept through the exit and cleared when the tooltip has exited", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps())
      s.send(TourStateMessage.ChangedOpenStep({ step: 0 }))
        .emitted(TourStateEvents.OpenedStep({ step: 0 }))
        .emitted(TourStateEvents.ActivatedStep({ step: 0 }))
      assert.strictEqual((s.model as any).lastTarget, "#a")
      s.send(TourStateMessage.ChangedOpenStep({ step: null }))
        .emitted(TourStateEvents.ClosedStep({ step: 0 }))
        .emitted(TourStateEvents.DeactivatedStep({ step: 0 }))
      assert.strictEqual((s.model as any).lastTarget, "#a")
      s.props(stateProps({ active: false })).send(TourStateMessage.ExitedTooltip())
      assert.isNull((s.model as any).lastTarget)
    }))
})

// ---------------------------------------------------------------------------
// The tour in an app, as a Play
// ---------------------------------------------------------------------------

const AppMessage = UiSchema.TaggedEnum({
  ClickedStart: {},
  RequestedTourStep: { step: Schema.Number },
  RequestedCloseTour: {},
  OpenedTourStep: { step: Schema.Number },
  ClosedTourStep: { step: Schema.Number },
  ActivatedFirstStep: {}
})
type AppMessage = typeof AppMessage.Type

const AppProps = Schema.Struct({
  mode: Schema.Literals(["guided", "beacon"]),
  closeOnOverlayClick: Schema.Boolean,
  withinPortal: Schema.Boolean
})

const App = Html.component({
  name: "App",
  props: AppProps,
  model: Schema.Struct({ active: Schema.Boolean, step: Schema.Number, log: Schema.Array(Schema.String) }),
  message: AppMessage
}).make({
  init: () => ({ active: false, step: 0, log: [] }),
  update: ($, message) => {
    const log = (entry: string) => [...$.model.log, entry]
    return AppMessage.match(message, {
      ClickedStart: () => $.evolve({ active: true, step: 0 }),
      RequestedTourStep: ({ step }) => $.evolve({ step, log: log(`step ${step}`) }),
      RequestedCloseTour: () => $.evolve({ active: $.props.mode === "beacon", log: log("close") }),
      OpenedTourStep: ({ step }) => $.evolve({ log: log(`open ${step}`) }),
      ClosedTourStep: ({ step }) => $.evolve({ log: log(`closed ${step}`) }),
      ActivatedFirstStep: () => $.evolve({ log: log("first") })
    })
  },
  view: (h, model) =>
    h.div(
      h.button.id("start").on("click", AppMessage.ClickedStart()).children("Start"),
      h.p.attr("data-log", "").children(model.log.join(", ")),
      Tour(h, {
        active: model.active || h.props.mode === "beacon",
        step: model.step,
        mode: h.props.mode,
        withinPortal: h.props.withinPortal,
        closeOnOverlayClick: h.props.closeOnOverlayClick,
        onStepChange: (step) => AppMessage.RequestedTourStep({ step }),
        onClose: AppMessage.RequestedCloseTour(),
        onStepOpen: (step) => AppMessage.OpenedTourStep({ step }),
        onStepClose: (step) => AppMessage.ClosedTourStep({ step }),
        steps: [
          TourStep({ target: "#start", title: "First", children: "One", onStepOpen: AppMessage.ActivatedFirstStep() }),
          TourStep({ target: "#start", title: "Second", children: "Two" }),
          TourStep({ title: "Third", children: "Three" })
        ]
      })
    )
})

const guided = { mode: "guided", closeOnOverlayClick: false, withinPortal: false } as const
const logText = (text: string) => Locator.text(text, { exact: true })
const tooltip = Locator.className("mantine-Tour-tooltip")
const button = (name: string) => HtmlLocator.role("button", { name })

// Mounted with the exited styles, the enter waits two frames, then the duration.
const settleEnter = Effect.gen(function*() {
  yield* TestAnimationFrames.fire()
  yield* TestAnimationFrames.fire()
  yield* TestClock.adjust("200 millis")
})

describe("Tour behaviour", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("Next, Back and Finish go through the caller; steps report opening and closing", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, guided)
        yield* play.expect(tooltip).toBeAbsent()
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.expect(Locator.className("mantine-Tour-title")).toHaveText("First")
        yield* play.expect(logText("open 0, first")).toExist()
        yield* play.expect(Locator.className("mantine-Tour-stepCounter")).toHaveText("1 of 3")
        yield* play.click(button("Next"))
        yield* play.expect(Locator.className("mantine-Tour-title")).toHaveText("Second")
        yield* play.expect(logText("open 0, first, step 1, closed 0, open 1")).toExist()
        yield* play.click(button("Back"))
        yield* play.expect(Locator.className("mantine-Tour-title")).toHaveText("First")
        yield* play.click(button("Next"))
        yield* play.click(button("Next"))
        yield* play.expect(Locator.className("mantine-Tour-title")).toHaveText("Third")
        yield* play.expect(button("Back")).toExist()
        // The last step's Next is Close: it closes the tour.
        yield* play.click(Locator.inside(Locator.className("mantine-Tour-navigation"), button("Close")))
        yield* play.expect(
          logText(
            "open 0, first, step 1, closed 0, open 1, step 0, closed 1, open 0, first, step 1, closed 0, open 1, step 2, closed 1, open 2, closed 2, close"
          )
        ).toExist()
      }))

    it.effect("the exit keeps the tooltip and overlay, with the out styles, until the transition ends", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, guided)
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.expect(tooltip).toHaveStyle({ opacity: "1", transform: "scale(1)" })
        yield* play.click(button("Skip"))
        yield* play.expect(logText("open 0, first, closed 0, close")).toExist()
        yield* TestAnimationFrames.fire()
        yield* TestAnimationFrames.fire()
        yield* play.expect(tooltip).toHaveStyle({ opacity: "0" })
        yield* play.expect(Locator.className("mantine-Tour-overlay")).toHaveStyle({ opacity: "0" })
        yield* TestClock.adjust("199 millis")
        yield* play.expect(tooltip).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(tooltip).toBeAbsent()
        yield* play.expect(Locator.className("mantine-Tour-overlay")).toBeAbsent()
      }))

    it.effect("the close button closes; the overlay closes only with closeOnOverlayClick", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, { ...guided, closeOnOverlayClick: true })
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.click(Locator.className("mantine-Tour-overlay"))
        yield* play.expect(logText("open 0, first, closed 0, close")).toExist()
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.click(Locator.className("mantine-Tour-closeButton"))
        yield* play.expect(logText("open 0, first, closed 0, close, open 0, first, closed 0, close")).toExist()
      }))

    it.effect("an overlay click without closeOnOverlayClick changes nothing", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, guided)
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.click(Locator.className("mantine-Tour-overlay"))
        yield* play.expect(tooltip).toExist()
        yield* play.expect(logText("open 0, first")).toExist()
      }))

    it.effect("keys from the root's mount: arrows move, Escape closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, guided)
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.mounted(TrackTourTarget, { _tag: "Pressed", action: "next" } satisfies TourTargetReport)
        yield* play.expect(Locator.className("mantine-Tour-title")).toHaveText("Second")
        yield* play.mounted(TrackTourTarget, { _tag: "Pressed", action: "previous" } satisfies TourTargetReport)
        yield* play.expect(Locator.className("mantine-Tour-title")).toHaveText("First")
        yield* play.mounted(TrackTourTarget, { _tag: "Pressed", action: "escape" } satisfies TourTargetReport)
        yield* play.expect(logText("open 0, first, step 1, closed 0, open 1, step 0, closed 1, open 0, first, closed 0, close"))
          .toExist()
      }))

    it.effect("a measured target places the tooltip (no data-centered) and cuts the spotlight", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, guided)
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.expect(tooltip).toHaveAttribute("data-centered", "true")
        yield* play.mounted(TrackTourTarget, {
          _tag: "Measured",
          rect,
          viewport: { width: 1000, height: 800 },
          scrolled: false
        } satisfies TourTargetReport)
        yield* play.expect(tooltip).toHaveAttributes({ "data-centered": false })
        yield* play.expect(tooltip).toHaveStyle({ width: "min(360px, var(--available-width, 360px))" })
        yield* play.expect(Locator.className("mantine-Tour-spotlight")).toHaveAttributes({
          x: "12",
          y: "2",
          width: "116",
          height: "66",
          rx: "4"
        })
      }))

    it.effect("beacon mode: beacons show once their targets match; one opens its step; close brings them back", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, { ...guided, mode: "beacon" })
        const beacons = Locator.className("mantine-Tour-beacon")
        yield* play.expect(beacons).toBeAbsent()
        yield* play.mounted(TrackTourTarget, { _tag: "Found", targets: ["#start"] } satisfies TourTargetReport)
        yield* play.expect(button("Start tour: First")).toExist()
        yield* play.expect(button("Start tour: Second")).toExist()
        yield* play.expect(tooltip).toBeAbsent()
        yield* play.click(button("Start tour: Second"))
        yield* settleEnter
        yield* play.expect(Locator.className("mantine-Tour-title")).toHaveText("Second")
        yield* play.expect(beacons).toBeAbsent()
        yield* play.click(Locator.className("mantine-Tour-closeButton"))
        yield* play.expect(button("Start tour: Second")).toExist()
        yield* play.expect(logText("step 1, open 1, closed 1, close")).toExist()
      }))

    it.effect("withinPortal puts the root in the top layer while active", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, { ...guided, withinPortal: true })
        const root = Locator.className("mantine-Tour-root")
        yield* play.expect(root).toHaveAttribute("popover", "manual")
        yield* play.click(button("Start"))
        yield* settleEnter
        yield* play.expect(tooltip).toExist()
      }))
  })
})

// ---------------------------------------------------------------------------
// The root's mount on a real DOM
// ---------------------------------------------------------------------------

const targetArgs = (args: Partial<TrackTourTargetArgs> = {}): TrackTourTargetArgs => ({
  target: "#target",
  watch: [],
  active: true,
  scroll: false,
  arrows: true,
  escape: true,
  rtl: false,
  returnFocusOnEnd: false,
  ...args
})

const runMount = (args: TrackTourTargetArgs) =>
  Effect.gen(function*() {
    const node = document.createElement("div")
    document.body.appendChild(node)
    const reports: Array<TourTargetReport> = []
    const fiber = yield* Effect.forkScoped(
      Stream.runForEach(trackTourTarget(node, args, Stream.make(args)), (report) => Effect.sync(() => reports.push(report)))
    )
    yield* Effect.sleep("5 millis")
    return { node, reports, fiber }
  })

const key = (init: KeyboardEventInit, target: EventTarget = document.body) => {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

describe("TrackTourTarget", () => {
  it.live("measures the target, waits for a late one, and reports the beacons' targets", () =>
    Effect.scoped(Effect.gen(function*() {
      const { reports } = yield* runMount(targetArgs({ target: "#late", watch: ["#late", "#never"] }))
      assert.deepStrictEqual(reports[0], { _tag: "Measured", rect: null, viewport: { width: window.innerWidth, height: window.innerHeight }, scrolled: false })
      const late = document.createElement("button")
      late.id = "late"
      document.body.appendChild(late)
      yield* Effect.sleep("5 millis")
      assert.deepStrictEqual(reports.find((r) => r._tag === "Found"), { _tag: "Found", targets: ["#late"] })
      const measured = reports.filter((r) => r._tag === "Measured")
      assert.isNotNull((measured[measured.length - 1] as any).rect)
      late.remove()
    })))

  it.live("arrows (swapped in rtl) and Escape, with Mantine's checks", () =>
    Effect.scoped(Effect.gen(function*() {
      const target = document.createElement("input")
      target.id = "target"
      document.body.appendChild(target)
      const { reports } = yield* runMount(targetArgs())
      const pressed = () => reports.filter((r) => r._tag === "Pressed").map((r) => (r as any).action)
      const right = key({ key: "ArrowRight" })
      assert.isTrue(right.defaultPrevented)
      key({ key: "ArrowLeft" })
      key({ key: "ArrowRight", shiftKey: true })
      key({ key: "ArrowRight" }, target) // inside the target (and an input)
      const editable = document.createElement("textarea")
      document.body.appendChild(editable)
      key({ key: "ArrowRight" }, editable)
      key({ key: "Escape" })
      key({ key: "Escape", isComposing: true })
      const stopper = document.createElement("div")
      stopper.setAttribute("data-mantine-stop-propagation", "true")
      document.body.appendChild(stopper)
      key({ key: "Escape" }, stopper)
      yield* Effect.sleep("5 millis")
      assert.deepStrictEqual(pressed(), ["next", "previous", "escape"])
      target.remove()
      editable.remove()
      stopper.remove()
    })))

  it.live("rtl swaps the arrows; disabled keys report nothing", () =>
    Effect.scoped(Effect.gen(function*() {
      const rtl = yield* runMount(targetArgs({ rtl: true }))
      key({ key: "ArrowRight" })
      yield* Effect.sleep("5 millis")
      assert.deepStrictEqual(rtl.reports.filter((r) => r._tag === "Pressed"), [{ _tag: "Pressed", action: "previous" }])
      yield* Fiber.interrupt(rtl.fiber)
      const off = yield* runMount(targetArgs({ arrows: false, escape: false }))
      const event = key({ key: "ArrowRight" })
      key({ key: "Escape" })
      yield* Effect.sleep("5 millis")
      assert.isFalse(event.defaultPrevented)
      assert.deepStrictEqual(off.reports.filter((r) => r._tag === "Pressed"), [])
    })))

  it.live("scrolls a target out of view into view, or calls scrollToHandler", () =>
    Effect.scoped(Effect.gen(function*() {
      const target = document.createElement("div")
      target.id = "target"
      document.body.appendChild(target)
      const scrolled: Array<unknown> = []
      target.scrollIntoView = (options?: unknown) => {
        scrolled.push(options)
      }
      target.getBoundingClientRect = () => ({ top: 5000, left: 0, width: 10, height: 10, right: 10, bottom: 5010, x: 0, y: 5000, toJSON: () => ({}) }) as DOMRect
      const { reports, fiber } = yield* runMount(targetArgs({ scroll: true }))
      assert.deepStrictEqual(scrolled, [{ behavior: "smooth", block: "center" }])
      assert.isTrue((reports.find((r) => r._tag === "Measured") as any).scrolled)
      yield* Fiber.interrupt(fiber)
      const handled: Array<HTMLElement> = []
      yield* runMount(targetArgs({ scroll: true, scrollToHandler: (element) => handled.push(element) }))
      assert.deepStrictEqual(handled, [target])
      assert.strictEqual(scrolled.length, 1)
      target.remove()
    })))

  it.live("returnFocusOnEnd gives focus back when the root goes", () =>
    Effect.gen(function*() {
      const before = document.createElement("button")
      document.body.appendChild(before)
      before.focus()
      yield* Effect.scoped(Effect.gen(function*() {
        yield* runMount(targetArgs({ returnFocusOnEnd: true, target: null }))
        const other = document.createElement("button")
        document.body.appendChild(other)
        other.focus()
      }))
      yield* Effect.sleep("20 millis")
      assert.strictEqual(document.activeElement, before)
      before.remove()
    }))
})
