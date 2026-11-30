import { HtmlCommand } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import { getTransitionStyles } from "../src/core/transitionStyles.ts"
import {
  Transition,
  TransitionEvents,
  TransitionMessage,
  WaitBeforeTransition,
  WaitForTransition
} from "../src/components/Transition.ts"

// Story.make and Story.parts are typed for components with a view; the
// headless Transition runs the same init/update.
const T = Transition as unknown as Parameters<typeof Story.make>[0]
const parts = (s: { model: unknown }, props: object) =>
  Story.parts(Transition as any, { model: s.model, props } as any) as unknown as {
    status: string
    shouldRender: boolean
    styles: Record<string, string>
  }

describe("Transition", () => {
  it.effect("enters: pre-entering paints the out styles, then entering, then entered", () =>
    Effect.gen(function*() {
      const props = { mounted: false, transition: "pop", duration: 200 }
      const s = yield* Story.make(T, props)
      assert.isFalse(parts(s, props).shouldRender)
      s.send(TransitionMessage.ChangedMounted({ mounted: true }))
      assert.strictEqual((s.model as any).status, "pre-entering")
      assert.deepStrictEqual(
        parts(s, { ...props, mounted: true }).styles,
        getTransitionStyles({ transition: "pop", state: "pre-entering", duration: 200, timingFunction: "ease" }) as any
      )
      s.resolve(HtmlCommand.WaitForPaint, undefined)
      assert.strictEqual((s.model as any).status, "entering")
      s.emitted(TransitionEvents.StartedEnter())
      s.resolve(WaitForTransition, TransitionMessage.CompletedTransition({ run: 1, mounted: true }))
      assert.strictEqual((s.model as any).status, "entered")
      s.emitted(TransitionEvents.Entered())
      assert.strictEqual(parts(s, { ...props, mounted: true }).styles.opacity, "1")
    }))

  it.effect("a change mid-flight wins over the stale run's results", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(T, { mounted: true, duration: 100 })
      s.send(TransitionMessage.ChangedMounted({ mounted: false }))
        .resolve(HtmlCommand.WaitForPaint, undefined)
        .emitted(TransitionEvents.StartedExit())
      // Reversing mid-exit interrupts the exit's timer (Mantine's clearAllTimeouts).
      s.send(TransitionMessage.ChangedMounted({ mounted: true }))
      assert.strictEqual((s.model as any).status, "pre-entering")
      assert.isFalse(s.pending.some((entry: any) => entry.command.name === "WaitForTransition"))
      s.resolve(HtmlCommand.WaitForPaint, undefined).emitted(TransitionEvents.StartedEnter())
        .resolve(WaitForTransition, TransitionMessage.CompletedTransition({ run: 2, mounted: true }))
        .emitted(TransitionEvents.Entered())
      assert.strictEqual((s.model as any).status, "entered")
    }))

  it.effect("delays, duration 0 and keepMounted", () =>
    Effect.gen(function*() {
      const delayed = yield* Story.make(T, { mounted: false, enterDelay: 50 })
      delayed.send(TransitionMessage.ChangedMounted({ mounted: true }))
      assert.strictEqual((delayed.model as any).status, "exited")
      delayed.resolve(WaitBeforeTransition, TransitionMessage.CompletedDelay({ run: 1, mounted: true }))
        .resolve(HtmlCommand.WaitForPaint, undefined)
        .emitted(TransitionEvents.StartedEnter())
        .resolve(WaitForTransition, TransitionMessage.CompletedTransition({ run: 1, mounted: true }))
        .emitted(TransitionEvents.Entered())

      const instant = yield* Story.make(T, { mounted: true, duration: 0 })
      instant.send(TransitionMessage.ChangedMounted({ mounted: false }))
        .emitted(TransitionEvents.StartedExit(), TransitionEvents.Exited())
      assert.strictEqual((instant.model as any).status, "exited")

      const kept = yield* Story.make(T, { mounted: false, keepMounted: true })
      const keptParts = parts(kept, { mounted: false, keepMounted: true })
      assert.isTrue(keptParts.shouldRender)
      assert.deepStrictEqual(keptParts.styles, { display: "none" })
    }))
})

import { Transition as MTransition } from "@mantine/core"
import { createElement } from "react"
import { expectParity, m } from "./parity.ts"

describe("Transition parity (server render)", () => {
  for (const transition of ["fade", "pop", "slide-down", "scale-y"]) {
    it.effect(`mounted ${transition}`, () =>
      expectParity(
        (h) =>
          Transition(h, {
            props: { mounted: true, transition, duration: 180 },
            view: (t) => t.shouldRender ? h.div.style(t.styles).children("x") : h.text("")
          }),
        m(MTransition, { mounted: true, transition, duration: 180 }, (styles: object) =>
          createElement("div", { style: styles }, "x"))
      ))
  }
  it.effect("unmounted renders nothing, keepMounted hides", () =>
    Effect.gen(function*() {
      yield* expectParity(
        (h) => Transition(h, { props: { mounted: false }, view: (t) => t.shouldRender ? h.div("x") : h.text("") }),
        m(MTransition, { mounted: false }, () => createElement("div", null, "x"))
      )
      yield* expectParity(
        (h) =>
          Transition(h, {
            props: { mounted: false, keepMounted: true, keepMountedMode: "display-none" },
            view: (t) => t.shouldRender ? h.div.style(t.styles).children("x") : h.text("")
          }),
        m(MTransition, { mounted: false, keepMounted: true, keepMountedMode: "display-none" }, (styles: object) =>
          createElement("div", { style: styles }, "x"))
      )
    }))
})
