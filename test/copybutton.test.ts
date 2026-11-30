// @vitest-environment happy-dom
import { CopyButton as MCopyButton, UnstyledButton as MUnstyledButton } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { TestClock } from "effect/testing"
import { createElement } from "react"
import {
  CopyButton,
  CopyButtonEvents,
  CopyButtonMessage,
  WaitBeforeReset,
  WriteClipboard
} from "../src/components/CopyButton.ts"
import { UnstyledButton } from "../src/components/UnstyledButton.ts"
import { expectParity, m } from "./parity.ts"

describe("CopyButton parity", () => {
  it.effect("draws what the closure draws, not copied yet", () =>
    expectParity(
      (h) =>
        CopyButton(h, {
          props: { value: "https://mantine.dev" },
          view: (copyButton) => copyButton.copy(h.button).children(copyButton.copied ? "Copied" : "Copy")
        }),
      m(MCopyButton, { value: "https://mantine.dev" }, ({ copied, copy }: { copied: boolean; copy: () => void }) =>
        createElement("button", { onClick: copy }, copied ? "Copied" : "Copy"))
    ))
  it.effect("on a polymorphic UnstyledButton", () =>
    expectParity(
      (h) =>
        CopyButton(h, {
          props: { value: "x", timeout: 2000 },
          view: (copyButton) => UnstyledButton(h, { component: copyButton.copy(h.button) }).children("Copy")
        }),
      m(MCopyButton, { value: "x", timeout: 2000 }, ({ copy }: { copy: () => void }) =>
        m(MUnstyledButton, { onClick: copy }, "Copy"))
    ))
})

const S = CopyButton as unknown as Parameters<typeof Story.make>[0]
const parts = (model: unknown, props: object) =>
  Story.parts(CopyButton as any, { model, props } as any) as unknown as { copied: boolean }

describe("CopyButton", () => {
  it.effect("a click writes the value; copied until the timeout", () =>
    Effect.gen(function*() {
      const props = { value: "hello", timeout: 500 }
      const s = yield* Story.make(S, props)
      assert.isFalse(parts(s.model, props).copied)
      s.send(CopyButtonMessage.ClickedCopy()).expectExact(WriteClipboard)
      assert.deepStrictEqual(s.pending[0]!.command.args, { value: "hello" })
      s.resolve(WriteClipboard, CopyButtonMessage.SucceededWriteClipboard({ value: "hello" }))
        .emitted(CopyButtonEvents.Copied({ value: "hello" }))
      assert.isTrue(parts(s.model, props).copied)
      assert.deepStrictEqual(s.pending[0]!.command.args, { timeout: 500 })
      s.resolve(WaitBeforeReset, CopyButtonMessage.CompletedWaitBeforeReset())
      assert.isFalse(parts(s.model, props).copied)
    }))

  it.effect("the timeout is 1000ms by default, and a new copy restarts it", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, { value: "a" })
      s.send(CopyButtonMessage.ClickedCopy())
        .resolve(WriteClipboard, CopyButtonMessage.SucceededWriteClipboard({ value: "a" }))
        .emitted(CopyButtonEvents.Copied({ value: "a" }))
      assert.deepStrictEqual(s.pending[0]!.command.args, { timeout: 1000 })
      // WaitBeforeReset is a `switch` Command: the second wait replaces the first.
      s.send(CopyButtonMessage.ClickedCopy())
        .resolve(WriteClipboard, CopyButtonMessage.SucceededWriteClipboard({ value: "a" }))
        .emitted(CopyButtonEvents.Copied({ value: "a" }))
      assert.isTrue((s.model as any).copied)
      s.resolve(WaitBeforeReset, CopyButtonMessage.CompletedWaitBeforeReset())
      assert.isFalse((s.model as any).copied)
    }))

  it.effect("a failed write leaves copied false", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, { value: "a" })
      s.send(CopyButtonMessage.ClickedCopy())
        .resolve(WriteClipboard, CopyButtonMessage.FailedWriteClipboard())
      assert.isFalse((s.model as any).copied)
      assert.strictEqual(s.pending.length, 0)
    }))

  it.effect("WriteClipboard writes with navigator.clipboard, and fails without it", () =>
    Effect.gen(function*() {
      const written: Array<string> = []
      const clipboard = { writeText: (text: string) => (written.push(text), Promise.resolve()) }
      Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true })
      assert.deepStrictEqual(
        yield* WriteClipboard.make({ value: "x" }).effect,
        CopyButtonMessage.SucceededWriteClipboard({ value: "x" })
      )
      assert.deepStrictEqual(written, ["x"])
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("denied")) },
        configurable: true
      })
      assert.deepStrictEqual(yield* WriteClipboard.make({ value: "x" }).effect, CopyButtonMessage.FailedWriteClipboard())
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true })
      assert.deepStrictEqual(yield* WriteClipboard.make({ value: "x" }).effect, CopyButtonMessage.FailedWriteClipboard())
    }))
})

const ShareMessage = UiSchema.TaggedEnum({ CopiedLink: { value: Schema.String } })

const Share = Html.component({
  name: "Share",
  model: Schema.Array(Schema.String),
  message: ShareMessage
}).make({
  init: () => [],
  update: ($, { value }) => [...$.model, value],
  view: (h, copies) =>
    h.div(
      CopyButton(h, {
        props: { value: "https://mantine.dev", timeout: 1000 },
        onEmit: { Copied: ({ value }) => ShareMessage.CopiedLink({ value }) },
        view: (copyButton) => copyButton.copy(h.button).children(copyButton.copied ? "Copied url" : "Copy url")
      }),
      h.p.attr("role", "status").children(copies.join(","))
    )
})

describe("CopyButton in a running app", () => {
  it.layer(TestHost.layer())("Play", (it) => {
    it.effect("copies on click, reports it, and resets after the timeout", () =>
      Effect.gen(function*() {
        const written: Array<string> = []
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: (text: string) => (written.push(text), Promise.resolve()) },
          configurable: true
        })
        const play = yield* HtmlPlay.make(Share, {})
        yield* play.click(HtmlLocator.role("button", { name: "Copy url" }))
        yield* play.expect(HtmlLocator.role("button", { name: "Copied url" })).toExist()
        yield* play.expect(HtmlLocator.role("status")).toHaveText("https://mantine.dev")
        assert.deepStrictEqual(written, ["https://mantine.dev"])
        yield* TestClock.adjust("999 millis")
        yield* play.expect(HtmlLocator.role("button", { name: "Copied url" })).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(HtmlLocator.role("button", { name: "Copy url" })).toExist()
      }))
  })
})
