import { Collapse as MCollapse } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Queue, Schema, Stream } from "effect"
import { Window } from "happy-dom"
import {
  AnimateCollapse,
  Collapse,
  type CollapseOptions,
  CollapseTransition,
  CollapseTransitionEvents,
  CollapseTransitionMessage,
  type CollapseTransitionProps,
  getAutoHeightDuration
} from "../src/components/Collapse.ts"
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

const port = (props: Record<string, unknown>) => (h: Html.H<never>) =>
  Collapse(h, { ...(props as unknown as CollapseOptions<never>), children: h.p("Content") })

const mantine = (props: Record<string, unknown>) => m(MCollapse, props, m("p", null, "Content"))

describe("Collapse parity", () => {
  // Closed Collapses compare against Mantine's `display-none` mode: in its
  // default `activity` mode React leaves the hidden content out of server
  // HTML, which the port keeps (see the declared divergences).
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["open", { expanded: true }],
    ["closed, display-none", { expanded: false, keepMountedMode: "display-none" }],
    ["closed, keepMounted false", { expanded: false, keepMounted: false }],
    ["open, keepMounted false", { expanded: true, keepMounted: false }],
    ["closed, no opacity, duration, style props, className, style", {
      expanded: false,
      keepMountedMode: "display-none",
      transitionDuration: 300,
      animateOpacity: false,
      mt: "md",
      className: "x",
      style: { color: "red" }
    }],
    ["open, timing, id", { expanded: true, transitionTimingFunction: "linear", transitionDuration: 120, id: "c" }],
    ["open, responsive style props", { expanded: true, p: { base: "xs", md: "xl" } }],
    ["open, horizontal", { expanded: true, orientation: "horizontal" }],
    ["closed, horizontal", { expanded: false, orientation: "horizontal", keepMountedMode: "display-none" }],
    ["open, automatic duration (null)", { expanded: true, transitionDuration: null }],
    ["duration 0 open", { expanded: true, transitionDuration: 0, className: "x" }],
    ["duration 0 open, keepMounted false", { expanded: true, transitionDuration: 0, keepMounted: false }],
    ["duration 0 closed, display-none", { expanded: false, transitionDuration: 0, keepMountedMode: "display-none" }],
    ["duration 0 closed, keepMounted false", { expanded: false, transitionDuration: 0, keepMounted: false }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity(port(props), mantine(props)))
  }

  it.effect("activity mode keeps the closed content, hidden, as display-none does", () =>
    Effect.gen(function*() {
      yield* expectParity(port({ expanded: false }), mantine({ expanded: false, keepMountedMode: "display-none" }))
      const html = yield* renderEffect(port({ expanded: false }))
      assert.match(html, /display:none/)
      assert.match(html, /<p>Content<\/p>/)
    }))
})

// ---------------------------------------------------------------------------
// useCollapse's state machine
// ---------------------------------------------------------------------------

const T = CollapseTransition as unknown as Parameters<typeof Story.make>[0]
const baseProps: CollapseTransitionProps = {
  expanded: false,
  transitionDuration: 200,
  transitionTimingFunction: "ease",
  orientation: "vertical",
  respectReducedMotion: false
}
const partsOf = (s: { model: unknown }, props: CollapseTransitionProps) =>
  Story.parts(CollapseTransition as any, { model: s.model, props } as any) as unknown as {
    state: string
    duration: number | null
    styles: () => Record<string, string>
  }
const Msg = CollapseTransitionMessage

describe("Collapse transition (useCollapse)", () => {
  it.effect("opens: display block on the first frame, the measured height on the second, auto once it ends", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(T, baseProps)
      assert.deepStrictEqual(partsOf(s, baseProps).styles(), { height: "0", overflow: "hidden", display: "none" })
      const open = { ...baseProps, expanded: true }
      s.props(open)
      s.send(Msg.ChangedExpanded({ expanded: true })).emitted(CollapseTransitionEvents.StartedTransition())
      s.send(Msg.PaintedFrame({ run: 1, frame: 1, size: 0 }))
      assert.strictEqual(partsOf(s, open).state, "entering")
      assert.deepStrictEqual(partsOf(s, open).styles(), {
        height: "0",
        overflow: "hidden",
        display: "block",
        willChange: "height"
      })
      s.send(Msg.PaintedFrame({ run: 1, frame: 2, size: 120 }))
      assert.deepStrictEqual(partsOf(s, open).styles(), {
        height: "120px",
        overflow: "hidden",
        display: "block",
        willChange: "height",
        transition: "height 200ms ease, opacity 200ms ease"
      })
      // The transition ends at the measured height: the styles go, height is auto again.
      s.send(Msg.EndedSizeTransition({ size: 120 })).emitted(CollapseTransitionEvents.EndedTransition())
      assert.strictEqual(partsOf(s, open).state, "entered")
      assert.deepStrictEqual(partsOf(s, open).styles(), {})
    }))

  it.effect("content that grew while opening keeps the new height", () =>
    Effect.gen(function*() {
      const open = { ...baseProps, expanded: true }
      const s = yield* Story.make(T, baseProps)
      s.props(open)
      s.send(Msg.ChangedExpanded({ expanded: true })).emitted(CollapseTransitionEvents.StartedTransition())
        .send(Msg.PaintedFrame({ run: 1, frame: 1, size: 0 }))
        .send(Msg.PaintedFrame({ run: 1, frame: 2, size: 120 }))
        .send(Msg.EndedSizeTransition({ size: 150 }))
        .emitted(CollapseTransitionEvents.EndedTransition())
      assert.strictEqual(partsOf(s, open).styles().height, "150px")
    }))

  it.effect("closes: from the measured height to 0, then the collapsed styles", () =>
    Effect.gen(function*() {
      const open = { ...baseProps, expanded: true, transitionTimingFunction: "linear" }
      const s = yield* Story.make(T, open)
      assert.deepStrictEqual(partsOf(s, open).styles(), {})
      const closed = { ...open, expanded: false }
      s.props(closed)
      s.send(Msg.ChangedExpanded({ expanded: false })).emitted(CollapseTransitionEvents.StartedTransition())
      s.send(Msg.PaintedFrame({ run: 1, frame: 1, size: 80 }))
      assert.strictEqual(partsOf(s, closed).state, "exiting")
      assert.deepStrictEqual(partsOf(s, closed).styles(), {
        height: "80px",
        willChange: "height",
        transition: "height 200ms linear, opacity 200ms linear"
      })
      s.send(Msg.PaintedFrame({ run: 1, frame: 2, size: 80 }))
      assert.deepStrictEqual(partsOf(s, closed).styles(), {
        height: "0",
        overflow: "hidden",
        willChange: "height",
        transition: "height 200ms linear, opacity 200ms linear"
      })
      // A transitionend of another property, or before the height reached 0, changes nothing.
      s.send(Msg.EndedSizeTransition({ size: 80 })).emitted(CollapseTransitionEvents.EndedTransition())
      assert.strictEqual(partsOf(s, closed).state, "exited")
      assert.deepStrictEqual(partsOf(s, closed).styles(), { height: "0", overflow: "hidden", display: "none" })
    }))

  it.effect("nothing to measure settles at once, both ways", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(T, baseProps)
      s.send(Msg.ChangedExpanded({ expanded: true })).emitted(CollapseTransitionEvents.StartedTransition())
        .send(Msg.PaintedFrame({ run: 1, frame: 1, size: 0 }))
        .send(Msg.PaintedFrame({ run: 1, frame: 2, size: 0 }))
        .emitted(CollapseTransitionEvents.EndedTransition())
      assert.strictEqual((s.model as any).state, "entered")
      s.send(Msg.ChangedExpanded({ expanded: false })).emitted(CollapseTransitionEvents.StartedTransition())
        .send(Msg.PaintedFrame({ run: 2, frame: 1, size: 0 }))
        .emitted(CollapseTransitionEvents.EndedTransition())
        .send(Msg.PaintedFrame({ run: 2, frame: 2, size: 0 }))
      assert.strictEqual((s.model as any).state, "exited")
      assert.deepStrictEqual((s.model as any).styles, { height: 0, overflow: "hidden", display: "none" })
    }))

  it.effect("a change mid-flight wins: frames of the superseded run are ignored", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(T, baseProps)
      s.send(Msg.ChangedExpanded({ expanded: true })).emitted(CollapseTransitionEvents.StartedTransition())
        .send(Msg.ChangedExpanded({ expanded: false })).emitted(CollapseTransitionEvents.StartedTransition())
        .send(Msg.PaintedFrame({ run: 1, frame: 1, size: 0 }))
      assert.strictEqual((s.model as any).state, "exited")
      assert.strictEqual((s.model as any).run, 2)
      // The first report of `expanded` (the initial value) starts nothing.
      s.send(Msg.ChangedExpanded({ expanded: false }))
      assert.strictEqual((s.model as any).run, 2)
    }))

  it.effect("automatic duration from the height, horizontal widths", () =>
    Effect.gen(function*() {
      const props = { ...baseProps, transitionDuration: null, orientation: "horizontal" as const }
      const s = yield* Story.make(T, props)
      assert.deepStrictEqual(partsOf(s, props).styles(), { width: "0", overflow: "hidden", display: "none" })
      s.props({ ...props, expanded: true })
      s.send(Msg.ChangedExpanded({ expanded: true })).emitted(CollapseTransitionEvents.StartedTransition())
        .send(Msg.PaintedFrame({ run: 1, frame: 1, size: 0 }))
        .send(Msg.PaintedFrame({ run: 1, frame: 2, size: 300 }))
      const styles = partsOf(s, { ...props, expanded: true }).styles()
      assert.strictEqual(styles.width, "300px")
      assert.strictEqual(styles.transition, `width ${getAutoHeightDuration(300)}ms ease, opacity ${getAutoHeightDuration(300)}ms ease`)
      assert.strictEqual(getAutoHeightDuration(300), 312)
      assert.strictEqual(getAutoHeightDuration(0), 0)
    }))

  it.effect("reduced motion with theme.respectReducedMotion: duration 0, no start event", () =>
    Effect.gen(function*() {
      const props = { ...baseProps, respectReducedMotion: true }
      const s = yield* Story.make(T, props)
      s.send(Msg.ChangedReducedMotion({ reduce: true }))
      assert.strictEqual(partsOf(s, props).duration, 0)
      s.send(Msg.ChangedExpanded({ expanded: true }))
      assert.strictEqual((s.model as any).run, 1)
    }))
})

// ---------------------------------------------------------------------------
// The mount: animation frames, measurements and transitionend on a real DOM
// ---------------------------------------------------------------------------

describe("AnimateCollapse mount", () => {
  it.live("reports two frames with the scroll height after a run starts, and the height's transitionend", () =>
    Effect.gen(function*() {
      const window = new Window()
      const node = window.document.createElement("div") as unknown as HTMLElement
      window.document.body.appendChild(node as any)
      Object.defineProperty(node, "scrollHeight", { value: 90 })
      const sent: Array<unknown> = []
      const args = yield* Queue.unbounded<{ run: number; orientation: "vertical" | "horizontal" }>()
      const initial = { run: 0, orientation: "vertical" as const }
      const mount = AnimateCollapse(initial)
      yield* Queue.offer(args, initial)
      yield* Effect.forkScoped(
        runMount(mount, node, initial, (message) => Effect.sync(() => sent.push(message)), Stream.fromQueue(args))
      )
      yield* Effect.sleep("20 millis")
      assert.deepStrictEqual(sent, [])
      yield* Queue.offer(args, { run: 1, orientation: "vertical" })
      yield* Effect.sleep("100 millis")
      assert.deepStrictEqual(sent, [
        CollapseTransitionMessage.PaintedFrame({ run: 1, frame: 1, size: 90 }),
        CollapseTransitionMessage.PaintedFrame({ run: 1, frame: 2, size: 90 })
      ])
      const ended = (propertyName: string, target: unknown) => {
        // happy-dom's TransitionEvent is a plain Event: give it the property.
        class TransitionEnd extends window.Event {
          readonly propertyName = propertyName
        }
        ;(target as any).dispatchEvent(new TransitionEnd("transitionend", { bubbles: true }))
      }
      ended("opacity", node)
      const child = window.document.createElement("span")
      node.appendChild(child as any)
      ended("height", child)
      ended("height", node)
      yield* Effect.sleep("10 millis")
      assert.deepStrictEqual(sent.slice(2), [CollapseTransitionMessage.EndedSizeTransition({ size: 90 })])
    }).pipe(Effect.scoped))
})

// ---------------------------------------------------------------------------
// Behaviour in a running tree
// ---------------------------------------------------------------------------

const HarnessMessage = UiSchema.TaggedEnum({ ClickedToggle: {}, StartedCollapse: {}, EndedCollapse: {} })

const Harness = Html.component({
  name: "CollapseHarness",
  model: Schema.Struct({ open: Schema.Boolean, log: Schema.String }),
  message: HarnessMessage
}).make({
  init: () => ({ open: false, log: "" }),
  update: {
    ClickedToggle: ($) => $.evolve({ open: (open) => !open }),
    StartedCollapse: ($) => $.evolve({ log: (log) => log + "start;" }),
    EndedCollapse: ($) => $.evolve({ log: (log) => log + "end;" })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log),
      h.button.on("click", HarnessMessage.ClickedToggle()).children("Toggle"),
      Collapse(h, {
        expanded: model.open,
        keepMounted: false,
        onTransitionStart: HarnessMessage.StartedCollapse(),
        onTransitionEnd: HarnessMessage.EndedCollapse(),
        children: h.p("Hidden text")
      })
    )
})

it.layer(TestHost.layer(), { buildPerTest: true })("Collapse behaviour", (it) => {
  it.effect("follows `expanded`, animates through the mount's frames and reports start and end", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      const panel = Locator.attr("aria-hidden")
      const log = Locator.tag("output")
      yield* play.expect(panel).toHaveAttributes({ "aria-hidden": "true", inert: "" })
      yield* play.expect(Locator.text("Hidden text")).toBeAbsent()
      yield* play.click("Toggle")
      yield* play.expect(log).toHaveText("start;")
      yield* play.expect(panel).toHaveAttributes({ "aria-hidden": "false", inert: false })
      // keepMounted false: the content shows as soon as the state leaves `exited`.
      yield* play.mounted(panel, AnimateCollapse, CollapseTransitionMessage.PaintedFrame({ run: 1, frame: 1, size: 0 }))
      yield* play.expect(Locator.text("Hidden text")).toExist()
      yield* play.expect(panel).toHaveStyle({ display: "block", overflow: "hidden", height: "0", willChange: "height" })
      yield* play.mounted(panel, AnimateCollapse, CollapseTransitionMessage.PaintedFrame({ run: 1, frame: 2, size: 64 }))
      yield* play.expect(panel).toHaveStyle({ height: "64px", transition: "height 200ms ease, opacity 200ms ease" })
      yield* play.mounted(panel, AnimateCollapse, CollapseTransitionMessage.EndedSizeTransition({ size: 64 }))
      yield* play.expect(log).toHaveText("start;end;")
      // Settled: no height or overflow of its own, so nothing is clipped.
      yield* play.expect(panel).toHaveStyle({ height: false, overflow: false, display: false, opacity: "1" })
    }))
})
