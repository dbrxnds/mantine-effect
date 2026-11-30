// @vitest-environment happy-dom
import { Button as MButton, FileButton as MFileButton } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import { createElement } from "react"
import { Button } from "../src/components/Button.ts"
import { FileButton, OpenFilePicker } from "../src/components/FileButton.ts"
import { expectParity, m } from "./parity.ts"

describe("FileButton parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["accept and multiple", { accept: "image/png,image/jpeg", multiple: true }],
    ["name and form", { name: "avatar", form: "profile" }],
    ["capture", { capture: "environment" }],
    ["capture true", { capture: true }],
    ["input props", { inputProps: { "data-testid": "file", id: "upload" } }],
    ["disabled", { disabled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) =>
          FileButton(h, {
            ...(props as any),
            onChange: () => undefined,
            children: (fileButton) => fileButton.trigger(h.button).children("Upload")
          }),
        m(MFileButton, { ...props, onChange: () => {} }, ({ onClick }: { onClick: () => void }) =>
          createElement("button", { onClick }, "Upload"))
      ))
  }
  it.effect("with a Mantine Button", () =>
    expectParity(
      (h) =>
        FileButton(h, {
          accept: "image/*",
          onChange: () => undefined,
          children: (fileButton) => fileButton.trigger(h.div).children(Button(h).children("Upload image"))
        }),
      m(MFileButton, { accept: "image/*", onChange: () => {} }, ({ onClick }: { onClick: () => void }) =>
        m("div", { onClick }, m(MButton, null, "Upload image")))
    ))
})

const UploadMessage = UiSchema.TaggedEnum({
  ChoseFile: { name: Schema.NullOr(Schema.String) },
  ChoseFiles: { names: Schema.Array(Schema.String) }
})

const Upload = Html.component({
  name: "Upload",
  props: Schema.Struct({ disabled: Schema.Boolean }),
  model: Schema.Array(Schema.String),
  message: UploadMessage
}).make({
  init: () => [],
  update: (_, message) =>
    UploadMessage.match(message, {
      ChoseFile: ({ name }) => [name ?? "none"],
      ChoseFiles: ({ names }) => names
    }),
  view: (h, chosen) =>
    h.div(
      h.div(
        FileButton(h, {
          disabled: h.props.disabled,
          onChange: (file) => UploadMessage.ChoseFile({ name: file === null ? null : file.name }),
          children: (fileButton) => fileButton.trigger(h.button).attr("aria-label", "Upload avatar").children("Upload")
        })
      ),
      h.p.attr("role", "status").children(chosen.join(","))
    )
})

const Photos = Html.component({
  name: "Photos",
  model: Schema.Array(Schema.String),
  message: UploadMessage
}).make({
  init: () => [],
  update: (_, message) =>
    UploadMessage.match(message, {
      ChoseFile: () => [],
      ChoseFiles: ({ names }) => names
    }),
  view: (h, chosen) =>
    h.div(
      h.div(
        FileButton(h, {
          multiple: true,
          accept: "image/*",
          resetKey: chosen.length,
          onChange: (files) => UploadMessage.ChoseFiles({ names: files.map((file) => file.name) }),
          children: (fileButton) => fileButton.trigger(h.button).children("Upload photos")
        })
      ),
      h.p.attr("role", "status").children(chosen.join(","))
    )
})

describe("FileButton", () => {
  const a = new File(["a"], "a.png", { type: "image/png" })
  const b = new File(["b"], "b.png", { type: "image/png" })

  it.effect("the trigger opens the picker; the input reports one file, or null", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Upload, { disabled: false })
      s.expectMount(OpenFilePicker())
        .change(Locator.tag("input"), { files: [a, b] })
        .expect(HtmlLocator.role("status")).toHaveText("a.png")
        .change(Locator.tag("input"), { files: [] })
        .expect(HtmlLocator.role("status")).toHaveText("none")
        .expect(Locator.tag("input")).toHaveAttributes({ type: "file", multiple: false, style: "display:none" })
    }))

  it.effect("with multiple, every file", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Photos, {})
      s.expectMount(OpenFilePicker())
        .change(Locator.tag("input"), { files: [a, b] })
        .expect(HtmlLocator.role("status")).toHaveText("a.png,b.png")
        .expect(Locator.tag("input")).toHaveAttributes({ multiple: "", accept: "image/*" })
    }))

  it.effect("a disabled FileButton attaches no picker", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Upload, { disabled: true })
      // No mount to acknowledge: the end check would fail on one.
      s.change(Locator.tag("input"), { files: [a] })
        .expect(HtmlLocator.role("status")).toHaveText("a.png")
    }))

  it.effect("OpenFilePicker clicks the file input before the trigger", () =>
    Effect.scoped(Effect.gen(function*() {
      const container = document.createElement("div")
      const input = document.createElement("input")
      input.type = "file"
      const trigger = document.createElement("button")
      container.append(input, trigger)
      let opened = 0
      input.addEventListener("click", () => opened++)
      const issued = OpenFilePicker() as unknown as {
        run: (node: HTMLElement, args: {}, changes: Stream.Stream<{}>, send: (a: never) => Effect.Effect<void>) => Effect.Effect<void>
      }
      yield* Effect.forkScoped(issued.run(trigger, {}, Stream.make({}), () => Effect.void))
      yield* Effect.yieldNow
      trigger.click()
      assert.strictEqual(opened, 1)
    })))

  it.layer(TestHost.layer())("Play", (it) => {
    it.effect("a new resetKey renders a new, empty input; the same key keeps it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Photos, {})
        const before = play.root.get(Locator.tag("input"))
        yield* play.change(Locator.tag("input"), { files: [a] })
        yield* play.expect(HtmlLocator.role("status")).toHaveText("a.png")
        // `resetKey: chosen.length` went from 0 to 1.
        assert.notStrictEqual(play.root.get(Locator.tag("input")), before)
        const kept = play.root.get(Locator.tag("input"))
        yield* play.change(Locator.tag("input"), { files: [b] })
        yield* play.expect(HtmlLocator.role("status")).toHaveText("b.png")
        assert.strictEqual(play.root.get(Locator.tag("input")), kept)
      }))
  })
})
