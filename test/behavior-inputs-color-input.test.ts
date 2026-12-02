// @vitest-environment happy-dom
/**
 * Behavior parity of ColorInput: focus and a press open the dropdown, blur
 * closes it and `fixOnBlur` puts the last valid value back, typing reports
 * complete colors through `onChangeEnd`, the picker and the swatches in the
 * dropdown (`closeOnColorSwatchClick`), `format` changes, `disallowInput`,
 * `readOnly`, `disabled`, `withPicker`, and no eye dropper where the browser
 * has none (happy-dom has no `EyeDropper`).
 *
 * The dropdown is the Popover port's (the kit's top layer): its wrappers are
 * unwrapped, as in the Popover scenarios (`behaviorOverlays.ts`).
 */
import { ColorInput as MColorInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, fill, focus, key, type Scenario, step, type Step, type, wait } from "./behavior.ts"
import { popoverProjection } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

const KEEP = [...ARIA_STATES, "readonly", "placeholder", "autocomplete", "spellcheck", "aria-label", "aria-valuetext"]

// happy-dom has no layout: the saturation area and the sliders (what a drag
// measures) get a 200x100 box at the origin; everything else keeps happy-dom's
// empty box, so the dropdown is placed as in the Popover scenarios.
const RECT = { left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100, x: 0, y: 0 }
const MEASURED = "[class*=-saturation], [class*=-slider]"
const emptyRect = Element.prototype.getBoundingClientRect
Element.prototype.getBoundingClientRect = function(this: Element) {
  return this.matches(MEASURED) ? ({ ...RECT, toJSON: () => RECT } as DOMRect) : emptyRect.call(this)
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 5)))

/** A mouse drag on the `index`th element matching `selector` (see the ColorPicker scenarios). */
const drag = (selector: string, points: ReadonlyArray<readonly [number, number]>, index = 0): Step =>
  step(`drag ${selector}`, async (root) => {
    const element = root.querySelectorAll(selector)[index] as HTMLElement
    const [first, ...rest] = points
    const at = (p: readonly [number, number]) => ({ bubbles: true, cancelable: true, clientX: p[0], clientY: p[1], button: 0 })
    element.dispatchEvent(new MouseEvent("mousedown", { ...at(first!), buttons: 1 }))
    await nextFrame()
    for (const point of rest) {
      document.dispatchEvent(new MouseEvent("mousemove", { ...at(point), buttons: 1 }))
      await nextFrame()
    }
    document.dispatchEvent(new MouseEvent("mouseup", { ...at(points[points.length - 1]!), buttons: 0 }))
  })

/** A press inside the dropdown: `mousedown` (which the dropdown cancels, so the input keeps focus), then a click. */
const pressIn = (selector: string, index = 0): Step =>
  step(`press ${selector}${index ? ` [${index}]` : ""}`, (root) => {
    const element = root.querySelectorAll(selector)[index] as HTMLElement
    const init = { bubbles: true, cancelable: true, button: 0 }
    const down = new MouseEvent("mousedown", { ...init, buttons: 1 })
    element.dispatchEvent(new PointerEvent("pointerdown", { ...init, buttons: 1, pointerType: "mouse" }))
    element.dispatchEvent(down)
    // A press on a button focuses it unless mousedown was cancelled.
    if (!down.defaultPrevented && element.matches("button")) element.focus()
    element.dispatchEvent(new PointerEvent("pointerup", { ...init, pointerType: "mouse" }))
    element.dispatchEvent(new MouseEvent("mouseup", init))
    element.dispatchEvent(new PointerEvent("click", { ...init, pointerType: "mouse" }))
  })

const INPUT = "input:not([type=hidden])"

/**
 * The dropdown is the Popover port's, unwrapped. The kit writes its own role
 * and tabindex on the dropdown (Mantine's `withRoles` props), which
 * `withRoles: false` can't remove (Popover.ts' header), so only those two
 * are left out, on the dropdown alone.
 */
const projection: typeof popoverProjection = {
  ...popoverProjection,
  ignoreWhere: (node, attr) =>
    popoverProjection.ignoreWhere!(node, attr) ||
    ((attr === "role" || attr === "tabindex") && String(node.attrs.class ?? "").includes("-dropdown"))
}

const colorInput = (props: Record<string, unknown>, initial: string, steps: ReadonlyArray<Step>, extra: Partial<Scenario> = {}): Scenario => ({
  initial: { v: initial },
  mantine: (s, set) =>
    m(MColorInput, {
      label: "Color",
      ...props,
      value: s.v,
      onChange: set("v"),
      onChangeEnd: set("end")
    }),
  port: (M, h, s, set) =>
    M.ColorInput(h, {
      label: "Color",
      ...(props as any),
      value: s.v as string,
      onChange: set("v"),
      onChangeEnd: set("end")
    }),
  steps,
  project: projection,
  keep: KEEP,
  ...extra
})

describe("behavior parity: ColorInput dropdown", () => {
  it.live("focus opens the dropdown, blur closes it", () =>
    behaviorParity(colorInput({}, "#c91a52", [focus(INPUT), blur()])))

  it.live("a press opens it; Escape doesn't close it; blur does", () =>
    behaviorParity(colorInput({}, "", [click(INPUT), key("Escape"), blur(), click(INPUT)])))

  it.live("readOnly and disabled: no dropdown", () =>
    behaviorParity(colorInput({ readOnly: true }, "#fff", [click(INPUT), type("x"), blur()])))

  it.live("disabled: no dropdown, no focus", () =>
    behaviorParity(colorInput({ disabled: true }, "#fff", [click(INPUT)])))

  it.live("withPicker false without swatches: no dropdown", () =>
    behaviorParity(colorInput({ withPicker: false }, "#fff", [click(INPUT)])))

  it.live("withPicker false with swatches", () =>
    behaviorParity(colorInput({ withPicker: false, swatches: ["#fa5252", "#228be6"] }, "", [click(INPUT), pressIn("[data-swatch]", 1)])))
})

describe("behavior parity: ColorInput typing", () => {
  it.live("typing reports each text, and each complete color through onChangeEnd", () =>
    behaviorParity(colorInput({}, "", [click(INPUT), type("#ff"), type("0"), type("000"), key("Backspace")])))

  it.live("fixOnBlur puts the last valid value back", () =>
    behaviorParity(colorInput({}, "#c91a52", [click(INPUT), fill(INPUT, "#zz"), blur()])))

  it.live("fixOnBlur keeps an emptied field empty", () =>
    behaviorParity(colorInput({}, "#c91a52", [click(INPUT), fill(INPUT, ""), blur()])))

  it.live("fixOnBlur false keeps invalid text", () =>
    behaviorParity(colorInput({ fixOnBlur: false }, "#c91a52", [click(INPUT), fill(INPUT, "nope"), blur()])))

  it.live("typed colors in another format are converted for onChangeEnd", () =>
    behaviorParity(colorInput({ format: "rgba" }, "", [click(INPUT), fill(INPUT, "#ff0000"), fill(INPUT, "rgb(0, 0, 255)"), blur()])))

  it.live("disallowInput: no typing, the dropdown still picks", () =>
    behaviorParity(colorInput({ disallowInput: true, swatches: ["#228be6"] }, "#fff", [click(INPUT), type("abc"), pressIn("[data-swatch]")])))

  it.live("the preview follows valid text only; withPreview false", () =>
    behaviorParity({
      initial: { a: "", b: "" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MColorInput, { label: "A", value: s.a, onChange: set("a") }),
          m(MColorInput, { label: "B", withPreview: false, value: s.b, onChange: set("b") })
        ),
      port: (M, h, s, set) => [
        M.ColorInput(h, { key: "a", label: "A", value: s.a as string, onChange: set("a") }),
        M.ColorInput(h, { key: "b", label: "B", withPreview: false, value: s.b as string, onChange: set("b") })
      ],
      project: {
        ...projection,
        unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 2
      },
      steps: [fill(INPUT, "#12"), fill(INPUT, "#123"), blur()],
      keep: KEEP
    }))
})

describe("behavior parity: ColorInput picker", () => {
  it.live("the picker's saturation area and hue slider", () =>
    behaviorParity(colorInput({}, "#c91a52", [click(INPUT), drag(".mantine-ColorInput-saturation", [[50, 50], [150, 20]]), wait(250), drag("[data-hue]", [[100, 5]]), wait(250), blur()])))

  it.live("the picker in rgba with the alpha slider", () =>
    behaviorParity(colorInput({ format: "rgba" }, "rgba(201, 26, 82, 1)", [click(INPUT), drag("[data-alpha]", [[100, 5]]), wait(250)])))

  it.live("a swatch sets the color and keeps the dropdown open", () =>
    behaviorParity(colorInput({ swatches: ["#2e2e2e", "#868e96", "#fa5252"] }, "", [click(INPUT), pressIn("[data-swatch]", 2), pressIn("[data-swatch]", 0)])))

  it.live("closeOnColorSwatchClick closes it; typing opens nothing until focus or a press", () =>
    behaviorParity(colorInput({ swatches: ["#2e2e2e", "#fa5252"], closeOnColorSwatchClick: true }, "", [click(INPUT), pressIn("[data-swatch]", 1), type("0"), click(INPUT)])))

  it.live("the picker opens on the current value each time", () =>
    behaviorParity(colorInput({}, "#c91a52", [click(INPUT), blur(), fill(INPUT, "#00ff00"), blur(), click(INPUT)])))

  it.live("a new format converts the value", () =>
    behaviorParity({
      initial: { v: "#c91a52", format: "hex" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MColorInput, { label: "C", value: s.v, format: s.format, onChange: set("v") }),
          m("button", { type: "button", id: "fmt", onClick: () => set("format")(s.format === "hex" ? "rgba" : "hsl") }, "fmt")
        ),
      port: (M, h, s, set) => [
        M.ColorInput(h, { label: "C", value: s.v as string, format: s.format as any, onChange: set("v") }),
        h.button.attrs({ type: "button", id: "fmt" }).on("click", set("format")(s.format === "hex" ? "rgba" : "hsl")).children("fmt")
      ],
      project: {
        ...projection,
        unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 2
      },
      steps: [click("#fmt"), click("#fmt")],
      keep: KEEP
    }))

  it.live("a new format while the dropdown is open: the picker converts too", () =>
    behaviorParity({
      initial: { v: "#c91a52", format: "hex" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MColorInput, { label: "C", value: s.v, format: s.format, onChange: set("v") }),
          m("button", { type: "button", id: "fmt", onClick: () => set("format")("rgba") }, "fmt")
        ),
      port: (M, h, s, set) => [
        M.ColorInput(h, { label: "C", value: s.v as string, format: s.format as any, onChange: set("v") }),
        h.button.attrs({ type: "button", id: "fmt" }).on("click", set("format")("rgba")).children("fmt")
      ],
      project: {
        ...projection,
        unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 2
      },
      // A click from script, so the input keeps focus and the dropdown stays open.
      steps: [click(INPUT), step("format from script", (root) => (root.querySelector("#fmt") as HTMLElement).click()), blur()],
      keep: KEEP
    }))

  it.live("focus, blur and click callbacks", () =>
    behaviorParity({
      initial: { v: "#fff" },
      mantine: (s, set) =>
        m(MColorInput, {
          value: s.v,
          onChange: set("v"),
          onFocus: () => set("focus")(true),
          onBlur: () => set("focus")(false),
          onClick: () => set("click")(true)
        }),
      port: (M, h, s, set) =>
        M.ColorInput(h, {
          value: s.v as string,
          onChange: set("v"),
          onFocus: set("focus")(true),
          onBlur: set("focus")(false),
          onClick: set("click")(true)
        }),
      steps: [click(INPUT), blur()],
      project: projection,
      keep: KEEP
    }))
})
