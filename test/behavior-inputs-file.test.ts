// @vitest-environment happy-dom
/**
 * Behavior parity of FileInput and FileButton: the button opens the picker
 * (a click on the hidden file input), the chosen files reach `onChange`, the
 * clear button empties the value and the input, and `readOnly`/`disabled`
 * open nothing.
 *
 * happy-dom has no file dialog: `pick` plays the browser's part, giving the
 * file input its `files` and firing `change`. The file input is stubbed so
 * a script can empty it (`value = ""`), as Mantine's reset does. After each
 * step, how many times the picker opened and which files the input holds are
 * written on it (`data-opened`, `data-files`), so both compare.
 */
import { Button as MButton, FileButton as MFileButton, FileInput as MFileInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, focus, key, type Scenario, step, type Step } from "./behavior.ts"
import { m } from "./parity.ts"

const FIELD = [...ARIA_STATES, "accept", "multiple", "name", "capture"]

interface Picked {
  readonly name: string
}

const stubbed = new WeakSet<HTMLInputElement>()

/** Gives the file input a script-settable `files` and `value`, and counts the clicks that open it. */
const stub = (input: HTMLInputElement) => {
  if (stubbed.has(input)) return
  stubbed.add(input)
  let files: Array<File> = []
  const list = () => Object.assign([...files], { item: (i: number) => files[i] ?? null })
  Object.defineProperty(input, "files", { configurable: true, get: list, set: (next: any) => (files = Array.from(next ?? [])) })
  Object.defineProperty(input, "value", {
    configurable: true,
    get: () => (files[0] ? `C:\\fakepath\\${files[0].name}` : ""),
    set: (next: string) => {
      if (next === "") files = []
    }
  })
  input.addEventListener("click", () => {
    input.setAttribute("data-opened-count", String(Number(input.getAttribute("data-opened-count") ?? "0") + 1))
  })
}

const fileInputs = (root: HTMLElement) => Array.from(root.querySelectorAll("input[type=file]")) as Array<HTMLInputElement>

/** Stubs the file inputs, then writes what they hold on them, after each step. */
const observe = step("observe file inputs", (root) => {
  for (const input of fileInputs(root)) {
    stub(input)
    input.setAttribute("data-opened", input.getAttribute("data-opened-count") ?? "0")
    input.setAttribute("data-files", Array.from(input.files ?? []).map((f) => f.name).join(","))
  }
})
const observed = (steps: ReadonlyArray<Step>): ReadonlyArray<Step> => [observe, ...steps.flatMap((s) => [s, observe])]

/** The browser's file dialog closing with `names` chosen. */
const pick = (...names: ReadonlyArray<string>): Step =>
  step(`pick ${names.join(", ") || "nothing"}`, (root) => {
    const input = fileInputs(root)[0]!
    stub(input)
    ;(input as any).files = names.map((name) => new File(["x"], name, { type: "text/plain" }))
    input.dispatchEvent(new Event("input", { bubbles: true }))
    input.dispatchEvent(new Event("change", { bubbles: true }))
  })

// The counter is the harness's, not the component's.
const project = { ignoreData: ["data-opened-count"] }

const names = (payload: unknown): unknown =>
  Array.isArray(payload) ? payload.map((f: Picked) => ({ name: f.name })) : payload === null ? null : { name: (payload as Picked).name }

const fileInput = (props: Record<string, unknown>, initial: unknown, steps: ReadonlyArray<Step>, extra: Partial<Scenario> = {}): Scenario => ({
  initial: { v: initial },
  mantine: (s, set) =>
    m(MFileInput, { label: "Resume", placeholder: "Pick a file", ...props, value: s.v, onChange: (p: unknown) => set("v")(names(p)) }),
  port: (M, h, s, set) =>
    M.FileInput(h, {
      label: "Resume",
      placeholder: "Pick a file",
      ...(props as any),
      value: s.v as any,
      onChange: (p: unknown) => set("v")(names(p))
    }),
  steps: observed(steps),
  project,
  keep: FIELD,
  ...extra
})

describe("behavior parity: FileInput", () => {
  it.live("the button opens the picker; a chosen file shows its name", () =>
    behaviorParity(fileInput({}, null, [click("button"), pick("cv.pdf"), click("button"), pick("letter.pdf")])))

  it.live("Enter and Space on the focused button open the picker", () =>
    behaviorParity(fileInput({}, null, [focus("button"), key("Enter"), key(" ")])))

  it.live("a dialog closed without a choice reports null", () =>
    behaviorParity(fileInput({}, { name: "old.pdf" }, [click("button"), pick()])))

  it.live("multiple: names joined; the clear button empties the value and the input", () =>
    behaviorParity(fileInput({ multiple: true, clearable: true }, [], [click("button"), pick("a.png", "b.png"), click(".mantine-CloseButton-root"), click("button"), pick("c.png")])))

  it.live("clearable: clear, then the input is empty", () =>
    behaviorParity(fileInput({ clearable: true }, null, [click("button"), pick("a.txt"), click(".mantine-CloseButton-root")])))

  it.live("clearable with a right section and clearSectionMode", () =>
    behaviorParity(fileInput({ clearable: true, rightSection: "R", clearSectionMode: "both" }, null, [pick("a.txt"), click(".mantine-CloseButton-root")])))

  it.live("a value the caller empties empties the input", () =>
    behaviorParity({
      ...fileInput({}, null, []),
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MFileInput, { label: "F", value: s.v, onChange: (p: unknown) => set("v")(names(p)) }),
          m("button", { type: "button", id: "reset", onClick: () => set("v")(null) }, "reset")
        ),
      port: (M, h, s, set) => [
        ...M.FileInput(h, { label: "F", value: s.v as any, onChange: (p: unknown) => set("v")(names(p)) }),
        h.button.attrs({ type: "button", id: "reset" }).on("click", set("v")(null)).children("reset")
      ],
      project: {
        ...project,
        unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 3
      },
      steps: observed([pick("a.txt"), click("#reset")])
    }))

  it.live("readOnly: opens nothing, no clear button", () =>
    behaviorParity(fileInput({ readOnly: true, clearable: true }, { name: "kept.pdf" }, [click("button")])))

  it.live("disabled: opens nothing", () =>
    behaviorParity(fileInput({ disabled: true }, null, [click("button")])))

  it.live("accept, name, capture and fileInputProps reach the file input", () =>
    behaviorParity(fileInput({ accept: "image/png", name: "avatar", capture: "user", fileInputProps: { "data-x": "1" } }, null, [click("button"), pick("me.png")])))

  it.live("error, description and a custom valueComponent", () =>
    behaviorParity({
      ...fileInput({}, null, []),
      mantine: (s, set) =>
        m(MFileInput, {
          label: "F",
          description: "PDF only",
          error: s.v !== null && !(s.v as Picked).name.endsWith(".pdf") ? "Not a PDF" : undefined,
          valueComponent: ({ value }: any) => m("span", { className: "v" }, `#${value.name}`),
          value: s.v,
          onChange: (p: unknown) => set("v")(names(p))
        }),
      port: (M, h, s, set) =>
        M.FileInput(h, {
          label: "F",
          description: "PDF only",
          error: s.v !== null && !(s.v as Picked).name.endsWith(".pdf") ? "Not a PDF" : undefined,
          valueComponent: (value: any) => h.span.attr("class", "v").children(`#${value.name}`),
          value: s.v as any,
          onChange: (p: unknown) => set("v")(names(p))
        }),
      steps: observed([pick("a.txt"), pick("b.pdf")]),
      keep: [...FIELD, "aria-describedby"]
    }))
})

describe("behavior parity: FileButton", () => {
  const fileButton = (props: Record<string, unknown>, steps: ReadonlyArray<Step>): Scenario => ({
    initial: { v: null, reset: 0 },
    mantine: (_, set) =>
      m(MFileButton as any, {
        ...props,
        onChange: (p: unknown) => set("v")(names(p))
      }, (buttonProps: any) => m(MButton, buttonProps, "Upload")),
    port: (M, h, _, set) =>
      M.FileButton(h, {
        ...(props as any),
        onChange: (p: unknown) => set("v")(names(p)),
        children: (fileButton: any) => M.Button(h, { component: fileButton.trigger(h.button) }).children("Upload")
      }),
    steps: observed(steps),
    project,
    keep: FIELD
  })

  it.live("the trigger opens the picker; the choice is reported", () =>
    behaviorParity(fileButton({}, [click("button"), pick("a.png"), click("button"), pick()])))

  it.live("multiple and accept", () =>
    behaviorParity(fileButton({ multiple: true, accept: "image/*" }, [click("button"), pick("a.png", "b.png")])))

  it.live("disabled opens nothing", () =>
    behaviorParity(fileButton({ disabled: true }, [click("button")])))

  it.live("keyboard on the trigger", () =>
    behaviorParity(fileButton({}, [focus("button"), key("Enter"), key(" ")])))
})

