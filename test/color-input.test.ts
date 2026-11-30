import { ColorInput as MColorInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import type { ReactElement } from "react"
import { ColorInput, DetectEyeDropper } from "../src/components/ColorInput.ts"
import { ColorMoveReport, TrackColorMove } from "../src/components/ColorPicker.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

const noop = () => {}

/**
 * `expectParity` for the closed input, with what the Popover port adds
 * around it (its declared divergences) taken out: the `display: contents`
 * wrapper around the target and the dropdown (a kit view returns one node),
 * and the kit's empty top-layer portal (Mantine renders no portal on the
 * server). Nothing else is normalized.
 */
const unwrapContents = (nodes: ReadonlyArray<NormalNode | string>): Array<NormalNode | string> =>
  nodes.flatMap((node) => {
    if (typeof node === "string") return [node]
    if (node.attrs["data-dialog-portal"] !== undefined) return []
    const style = node.attrs.style as Record<string, string> | undefined
    if (node.tag === "div" && node.attrs.class === undefined && style?.display === "contents") {
      return unwrapContents(node.children)
    }
    return [{ ...node, children: unwrapContents(node.children) }]
  })

const expectClosedParity = (port: (h: Html.H<never>) => unknown, mantine: ReactElement) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(unwrapContents(normalizeEffect(portHtml)), unwrapContents(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

describe("ColorInput parity (closed)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label description value", { label: "Color", description: "Pick", value: "#ff0000" }],
    ["invalid value", { value: "nope", placeholder: "Pick" }],
    ["error, required", { label: "Color", error: "Bad", required: true, value: "#00f" }],
    ["no preview, rgba, disabled", { value: "rgba(1,2,3,0.5)", format: "rgba", withPreview: false, disabled: true }],
    ["sizes, radius, variant", { size: "lg", radius: "xl", variant: "filled", value: "#123" }],
    ["readOnly, disallowInput", { readOnly: true, disallowInput: true, value: "#123456" }],
    ["sections", { leftSection: "L", rightSection: "R" }],
    ["name, styles api", { name: "c", className: "x", classNames: { input: "i", colorPreview: "p" }, mt: "md" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectClosedParity(
        (h) => ColorInput(h, { id: "ci", ...props } as any),
        m(MColorInput, { id: "ci", onChange: noop, ...props })
      ))
  }
})

const NoopHtmlHost = Layer.succeed(Html.Host, {
  focus: () => {},
  blur: () => {},
  scrollIntoView: () => {},
  measure: () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
  select: () => {},
  requestSubmit: () => false,
  showPicker: () => false
})

const Message = UiSchema.TaggedEnum({
  ChangedColor: { color: Schema.String },
  SettledColor: { color: Schema.String },
  BlurredColor: {}
})
const Form = Html.component({
  name: "Form",
  props: Schema.Struct({ close: Schema.Boolean }),
  model: Schema.Struct({ color: Schema.String, log: Schema.Array(Schema.String) }),
  message: Message
}).make({
  init: () => ({ color: "#ff0000", log: [] }),
  update: ($, message) =>
    Message.match(message, {
      ChangedColor: ({ color }) => $.evolve({ color, log: (log) => [...log, `change ${color}`] }),
      SettledColor: ({ color }) => $.evolve({ log: (log) => [...log, `end ${color}`] }),
      BlurredColor: () => $.evolve({ log: (log) => [...log, "blur"] })
    }),
  view: (h, model) =>
    h.div.children(
      ColorInput(h, {
        label: "Brand",
        value: model.color,
        swatches: ["#00ff00"],
        closeOnColorSwatchClick: h.props.close,
        onChange: (color) => Message.ChangedColor({ color }),
        onChangeEnd: (color) => Message.SettledColor({ color }),
        onBlur: Message.BlurredColor()
      }),
      h.output.children(model.log.join(","))
    )
})
const input = HtmlLocator.role("textbox", { name: "Brand" })
const output = Locator.tag("output")
const picker = Locator.className("mantine-ColorInput-wrapper")
const saturation = Locator.className("mantine-ColorInput-saturation")

it.layer(Layer.mergeAll(TestHost.layer(), NoopHtmlHost), { buildPerTest: true })("ColorInput behaviour", (it) => {
  it.effect("typing sends the text, and a complete color its end; blur fixes an invalid text", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Form, { close: false })
      yield* play.type(input, "#00f")
      yield* play.expect(output).toHaveText("change #00f,end #0000ff")
      yield* play.type(input, "#00")
      yield* play.expect(output).toHaveText(/change #00$/)
      yield* play.blur(input)
      yield* play.expect(output).toHaveText(/change #00,change #00f,blur$/)
      yield* play.expect(input).toHaveValue("#00f")
    }))

  it.effect("focus opens the picker, which moves the color; a swatch closes it with closeOnColorSwatchClick", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Form, { close: true })
      yield* play.expect(saturation).toBeAbsent()
      yield* play.focus(input)
      yield* play.expect(saturation).toExist()
      yield* play.expect(saturation).toHaveAttribute("tabindex", "-1")
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.Moved({ x: 1, y: 0.5 }))
      yield* play.expect(output).toHaveText("change #800000")
      yield* play.click(HtmlLocator.role("button", { name: "#00ff00" }))
      yield* play.expect(output).toHaveText("change #800000,change #00ff00,end #00ff00")
      yield* play.expect(saturation).toBeAbsent()
      yield* play.expect(picker).toExist()
    }))

  it.effect("the eye dropper shows where supported and sends its pick", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Form, { close: false })
      yield* play.expect(HtmlLocator.role("button")).toBeAbsent()
      yield* play.mounted(input, DetectEyeDropper, true)
      const button = Locator.className("mantine-ColorInput-eyeDropperButton")
      yield* play.expect(button).toHaveAttributes({ type: "button", "data-variant": "subtle" })
      const global = globalThis as { EyeDropper?: unknown }
      global.EyeDropper = class {
        open() {
          return Promise.resolve({ sRGBHex: "#0000ff" })
        }
      }
      yield* play.click(button)
      delete global.EyeDropper
      yield* play.expect(output).toHaveText("change #0000ff,end #0000ff")
    }))
})
