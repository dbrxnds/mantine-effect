// @vitest-environment happy-dom
/**
 * Behavior parity of ColorPicker (and the standalone HueSlider and
 * AlphaSlider): the saturation area and the sliders with the keyboard and
 * dragged with the mouse (`useMove`), swatches, formats, a value set from
 * outside (the hue surviving a gray), a refused change, `focusable`,
 * `withPicker` and the hidden input.
 *
 * happy-dom has no layout: every element measures 200×100 at the origin
 * (`getBoundingClientRect`), so a drag's client coordinates map to known
 * positions.
 */
import { AlphaSlider as MAlphaSlider, ColorPicker as MColorPicker, HueSlider as MHueSlider } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, focus, key, type Scenario, step, type Step, wait } from "./behavior.ts"
import { m } from "./parity.ts"

const KEEP = [...ARIA_STATES, "aria-label", "aria-valuetext", "name"]

const RECT = { left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100, x: 0, y: 0 }
Element.prototype.getBoundingClientRect = function() {
  return { ...RECT, toJSON: () => RECT } as DOMRect
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 5)))

/**
 * A mouse drag on the `index`th element matching `selector`: a press at the
 * first point, moves on the document to the others (one per animation
 * frame, as `useMove` samples them), and a release.
 */
const drag = (selector: string, points: ReadonlyArray<readonly [number, number]>, index = 0): Step =>
  step(`drag ${selector} through ${points.map((p) => p.join(",")).join(" ")}`, async (root) => {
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

const SATURATION = ".mantine-ColorPicker-saturation"
const HUE = "[data-hue]"
const ALPHA = "[data-alpha]"

const picker = (props: Record<string, unknown>, initial: string, steps: ReadonlyArray<Step>, extra: Partial<Scenario> = {}): Scenario => ({
  initial: { v: initial },
  mantine: (s, set) =>
    m(MColorPicker, {
      saturationLabel: "Saturation",
      hueLabel: "Hue",
      alphaLabel: "Alpha",
      ...props,
      value: s.v,
      onChange: set("v"),
      onChangeEnd: set("end"),
      onColorSwatchClick: set("swatch")
    }),
  port: (M, h, s, set) =>
    M.ColorPicker(h, {
      saturationLabel: "Saturation",
      hueLabel: "Hue",
      alphaLabel: "Alpha",
      ...(props as any),
      value: s.v as string,
      onChange: set("v"),
      onChangeEnd: set("end"),
      onColorSwatchClick: set("swatch")
    }),
  steps,
  keep: KEEP,
  ...extra
})

describe("behavior parity: ColorPicker keyboard", () => {
  it.live("the saturation area moves by 5% with the arrows, clamped", () =>
    behaviorParity(picker({}, "#c91a52", [
      focus(SATURATION),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowUp"),
      key("ArrowDown"),
      key("ArrowLeft"),
      key("Enter")
    ])))

  it.live("the saturation area stops at its edges", () =>
    behaviorParity(picker({}, "#ffffff", [focus(SATURATION), key("ArrowRight"), key("ArrowUp"), key("ArrowUp")])))

  it.live("the hue slider: left and right, not up and down", () =>
    behaviorParity(picker({}, "#c91a52", [focus(HUE), key("ArrowRight"), key("ArrowRight"), key("ArrowUp"), key("ArrowLeft")])))

  it.live("the hue wraps nowhere: 0 stays 0", () =>
    behaviorParity(picker({}, "#ff0000", [focus(HUE), key("ArrowLeft"), key("ArrowRight")])))

  it.live("the alpha slider in rgba", () =>
    behaviorParity(picker({ format: "rgba" }, "rgba(201, 26, 82, 0.5)", [focus(ALPHA), key("ArrowLeft"), key("ArrowLeft"), key("ArrowRight")])))

  it.live("hsla and hexa formats", () =>
    behaviorParity({
      ...picker({ format: "hsla" }, "hsla(200, 50%, 50%, 1)", [focus(SATURATION), key("ArrowLeft"), focus(HUE), key("ArrowRight"), focus(ALPHA), key("ArrowLeft")])
    }))

  it.live("hexa", () =>
    behaviorParity(picker({ format: "hexa" }, "#c91a52ff", [focus(ALPHA), key("ArrowLeft"), focus(SATURATION), key("ArrowDown")])))

  it.live("hsl and rgb", () =>
    behaviorParity(picker({ format: "hsl" }, "hsl(10, 60%, 40%)", [focus(SATURATION), key("ArrowRight"), focus(HUE), key("ArrowRight")])))

  it.live("Tab moves through the controls; focusable false takes them out", () =>
    behaviorParity({
      ...picker({ format: "rgba", swatches: ["#fff", "#000"] }, "#c91a52", []),
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MColorPicker, { format: "rgba", swatches: ["#fff", "#000"], value: s.v, onChange: set("v") }),
          m(MColorPicker, { focusable: false, swatches: ["#fff"], value: s.v, onChange: set("v") })
        ),
      port: (M, h, s, set) => [
        M.ColorPicker(h, { key: "a", format: "rgba", swatches: ["#fff", "#000"], value: s.v as string, onChange: set("v") }),
        M.ColorPicker(h, { key: "b", focusable: false, swatches: ["#fff"], value: s.v as string, onChange: set("v") })
      ],
      project: { unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 2 },
      steps: [focus(SATURATION), key("Tab"), key("Tab"), key("Tab"), key("Tab"), key("Tab")]
    }))
})

describe("behavior parity: ColorPicker mouse", () => {
  it.live("dragging the saturation area", () =>
    behaviorParity(picker({}, "#c91a52", [drag(SATURATION, [[50, 50], [150, 20], [100, 80]]), wait(250)])))

  it.live("a drag past the edges clamps", () =>
    behaviorParity(picker({}, "#c91a52", [drag(SATURATION, [[10, 10], [-50, -50], [400, 300]]), wait(250)])))

  it.live("dragging the hue and alpha sliders", () =>
    behaviorParity(picker({ format: "rgba" }, "rgba(201, 26, 82, 1)", [drag(HUE, [[0, 5], [100, 5], [150, 5]]), wait(250), drag(ALPHA, [[100, 5], [20, 5]]), wait(250)])))

  it.live("a press without a move", () =>
    behaviorParity(picker({}, "#c91a52", [drag(SATURATION, [[40, 60]]), wait(250)])))

  it.live("a refused change keeps the value; the thumbs still follow", () =>
    behaviorParity({
      ...picker({}, "#c91a52", []),
      mantine: (s, set) => m(MColorPicker, { value: s.v, onChange: set("attempt"), onChangeEnd: set("end") }),
      port: (M, h, s, set) => M.ColorPicker(h, { value: s.v as string, onChange: set("attempt"), onChangeEnd: set("end") }),
      steps: [focus(SATURATION), key("ArrowRight"), drag(HUE, [[100, 5]]), wait(250)]
    }))
})

describe("behavior parity: ColorPicker swatches and values", () => {
  it.live("a swatch sets the color as given and reports it converted", () =>
    behaviorParity(picker({ format: "rgba", swatches: ["#2e2e2e", "#868e96", "rgba(250, 82, 82, 0.5)"] }, "rgba(0, 0, 0, 1)", [
      click("[data-swatch]", 1),
      click("[data-swatch]", 2),
      focus("[data-swatch]"),
      key("Enter"),
      key(" ")
    ])))

  it.live("withPicker false: swatches only", () =>
    behaviorParity(picker({ withPicker: false, swatches: ["#fa5252", "#228be6"], swatchesPerRow: 2 }, "#fa5252", [click("[data-swatch]", 1)])))

  it.live("a value set from outside moves the thumbs; a gray keeps the hue", () =>
    behaviorParity({
      initial: { v: "#c91a52" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MColorPicker, { value: s.v, onChange: set("v") }),
          m("button", { type: "button", id: "red", onClick: () => set("v")("#ff0000") }, "red"),
          m("button", { type: "button", id: "gray", onClick: () => set("v")("#808080") }, "gray"),
          m("button", { type: "button", id: "bad", onClick: () => set("v")("nope") }, "bad")
        ),
      port: (M, h, s, set) => [
        M.ColorPicker(h, { value: s.v as string, onChange: set("v") }),
        h.button.attrs({ type: "button", id: "red" }).on("click", set("v")("#ff0000")).children("red"),
        h.button.attrs({ type: "button", id: "gray" }).on("click", set("v")("#808080")).children("gray"),
        h.button.attrs({ type: "button", id: "bad" }).on("click", set("v")("nope")).children("bad")
      ],
      project: { unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 4 },
      steps: [click("#red"), focus(HUE), key("ArrowRight"), click("#gray"), focus(HUE), key("ArrowRight"), click("#bad"), focus(SATURATION), key("ArrowRight")],
      keep: KEEP
    }))

  it.live("a new format sends the color converted", () =>
    behaviorParity({
      initial: { v: "#c91a52", format: "hex" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MColorPicker, { value: s.v, format: s.format, onChange: set("v") }),
          m("button", { type: "button", id: "rgba", onClick: () => set("format")("rgba") }, "rgba"),
          m("button", { type: "button", id: "hsl", onClick: () => set("format")("hsl") }, "hsl")
        ),
      port: (M, h, s, set) => [
        M.ColorPicker(h, { value: s.v as string, format: s.format as any, onChange: set("v") }),
        h.button.attrs({ type: "button", id: "rgba" }).on("click", set("format")("rgba")).children("rgba"),
        h.button.attrs({ type: "button", id: "hsl" }).on("click", set("format")("hsl")).children("hsl")
      ],
      project: { unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 3 },
      steps: [click("#rgba"), focus(ALPHA), key("ArrowLeft"), click("#hsl")],
      keep: KEEP
    }))

  it.live("name renders a hidden input with the value", () =>
    behaviorParity(picker({ name: "color" }, "#c91a52", [focus(SATURATION), key("ArrowRight")], {
      project: {
        // A hidden input's `value` attribute is its value; both write it.
      }
    })))
})

describe("behavior parity: HueSlider and AlphaSlider", () => {
  it.live("HueSlider alone", () =>
    behaviorParity({
      initial: { v: 120 },
      mantine: (s, set) => m(MHueSlider, { value: s.v, onChange: set("v"), onChangeEnd: set("end"), "aria-label": "Hue" }),
      port: (M, h, s, set) => M.HueSlider(h, { value: s.v as number, onChange: set("v"), onChangeEnd: set("end"), "aria-label": "Hue" } as any),
      steps: [focus("[role=slider]"), key("ArrowRight"), key("ArrowLeft"), key("ArrowLeft"), drag("[role=slider]", [[50, 5], [180, 5]])],
      keep: KEEP
    }))

  it.live("AlphaSlider alone", () =>
    behaviorParity({
      initial: { v: 0.5 },
      mantine: (s, set) => m(MAlphaSlider, { color: "#1c7ed6", value: s.v, onChange: set("v"), onChangeEnd: set("end") }),
      port: (M, h, s, set) => M.AlphaSlider(h, { color: "#1c7ed6", value: s.v as number, onChange: set("v"), onChangeEnd: set("end") }),
      steps: [focus("[role=slider]"), key("ArrowRight"), key("ArrowRight"), drag("[role=slider]", [[10, 5], [133, 5]])],
      keep: KEEP
    }))
})
