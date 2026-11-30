// @vitest-environment happy-dom
import { FileInput as MFileInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { FileInput, OpenFileInputPicker } from "../src/components/FileInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}
const file = (name: string) => new File(["x"], name, { type: "text/plain" })

describe("FileInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label description placeholder", { label: "Resume", description: "PDF only", placeholder: "Pick a file" }],
    ["error required", { label: "Resume", error: "Required", required: true }],
    ["success", { label: "Resume", success: "Uploaded" }],
    ["value", { label: "Resume", value: file("cv.pdf"), onChange: noop }],
    ["multiple values", { multiple: true, value: [file("a.txt"), file("b.txt")], onChange: noop }],
    ["accept name form capture", { accept: "image/png,image/jpeg", name: "avatar", form: "f", capture: "user" }],
    ["file input props", { fileInputProps: { "data-x": "1" } }],
    ["clearable with value", { clearable: true, value: file("a.txt"), onChange: noop }],
    ["clearable without value", { clearable: true }],
    ["clearable read-only", { clearable: true, readOnly: true, value: file("a.txt"), onChange: noop }],
    ["clearable with right section", { clearable: true, value: file("a.txt"), rightSection: "R", onChange: noop }],
    ["clear section mode clear", { clearable: true, value: file("a.txt"), rightSection: "R", clearSectionMode: "clear", onChange: noop }],
    ["clear button props", { clearable: true, value: file("a.txt"), clearButtonProps: { "aria-label": "Clear file" }, onChange: noop }],
    ["disabled lg", { disabled: true, size: "lg", radius: "xl", label: "Resume" }],
    ["variant filled, sections", { variant: "filled", leftSection: "L", leftSectionWidth: 30 }],
    ["style props", { mt: "md", className: "fi", classNames: { input: "fii", placeholder: "fp" }, placeholder: "P" }],
    ["responsive style props", { mt: { base: "xs", sm: "lg" } }],
    ["unstyled", { unstyled: true, placeholder: "P" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => FileInput(h, { id: "fi", ...props } as any), m(MFileInput, { id: "fi", ...props })))
  }
  it.effect("value component", () =>
    expectParity(
      (h) => FileInput(h, { id: "fi", value: { name: "a.txt" }, valueComponent: (value) => h.b(value?.name ?? "") }),
      m(MFileInput, {
        id: "fi",
        value: file("a.txt"),
        onChange: noop,
        valueComponent: ({ value }: { value: File | null }) => m("b", null, value?.name)
      })
    ))
})

describe("FileInput behaviour", () => {
  const UploadMessage = UiSchema.TaggedEnum({ ChoseFiles: { files: Schema.Array(Schema.instanceOf(File)) } })
  const Upload = Html.component({
    name: "Upload",
    model: Schema.Struct({ names: Schema.Array(Schema.String) }),
    message: UploadMessage
  }).make({
    init: () => ({ names: [] as ReadonlyArray<string> }),
    update: (_, { files }) => ({ names: files.map((f) => f.name) }),
    view: (h, model) =>
      h.div.children(
        ...FileInput(h, {
          label: "Attachments",
          multiple: true,
          clearable: true,
          placeholder: "None",
          value: model.names.map((name) => ({ name })),
          onChange: (files) => UploadMessage.ChoseFiles({ files })
        }),
        h.output.children(model.names.join(","))
      )
  })
  const picker = Locator.attr("type", "file")
  const button = HtmlLocator.label("Attachments")

  it.effect("choosing files sends them, the names show, and the clear button empties the value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Upload, {})
      s.expectMount(OpenFileInputPicker({ empty: true }))
        .expect(button).toHaveText("None")
        .change(picker, { files: [file("a.txt"), file("b.txt")] })
        .expect(Locator.tag("output")).toHaveText("a.txt,b.txt")
        .expect(button).toHaveText("a.txt, b.txt")
        .expectMount(OpenFileInputPicker({ empty: false }))
        .click(Locator.attr("data-variant", "subtle"))
        .expect(Locator.tag("output")).toHaveText("")
        .expectMount(OpenFileInputPicker({ empty: true }))
    }))
})

describe("FileInput in the browser host", () => {
  const wait = (ms = 5) => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const Plain = Html.component({
    name: "Plain",
    props: Schema.Struct({ readOnly: Schema.Boolean }),
    model: Schema.Struct({}),
    message: Schema.Never
  }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) => h.div.children(...FileInput(h, { id: "f", readOnly: h.props.readOnly, onChange: () => undefined as never }))
  })

  it.live("clicking the button opens the picker, unless read-only", () =>
    Effect.gen(function*() {
      for (const readOnly of [false, true]) {
        document.body.innerHTML = `<main id="app"></main>`
        yield* BrowserHost.mountEffect(Plain, { readOnly }, document.getElementById("app")!)
        yield* wait()
        const picker = document.querySelector("input[type=file]") as HTMLInputElement
        let opened = 0
        picker.addEventListener("click", (event) => {
          opened++
          event.preventDefault()
        })
        ;(document.getElementById("f") as HTMLButtonElement).click()
        assert.strictEqual(opened, readOnly ? 0 : 1)
      }
    }).pipe(Effect.scoped))
})
