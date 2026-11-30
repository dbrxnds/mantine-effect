// @vitest-environment happy-dom
import {
  Burger as MBurger,
  ColorSwatch as MColorSwatch,
  Indicator as MIndicator,
  LoadingOverlay as MLoadingOverlay,
  Overlay as MOverlay,
  Skeleton as MSkeleton
} from "@mantine/core"
import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { Burger } from "../src/components/Burger.ts"
import { ColorSwatch } from "../src/components/ColorSwatch.ts"
import { Indicator } from "../src/components/Indicator.ts"
import { LoadingOverlay } from "../src/components/LoadingOverlay.ts"
import { Overlay } from "../src/components/Overlay.ts"
import { Skeleton } from "../src/components/Skeleton.ts"
import { expectParity, m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/** Parity, minus attributes Mantine leaks onto the DOM through `...others` (Burger's `color`). */
const expectParityDropping = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  leaked: ReadonlyArray<string>
) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
      nodes.map((node) =>
        typeof node === "string" ? node : {
          ...node,
          attrs: Object.fromEntries(Object.entries(node.attrs).filter(([key]) => !leaked.includes(key))),
          children: strip(node.children)
        }
      )
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml), strip(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

describe("Skeleton parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["size radius", { height: 8, width: "70%", radius: "xl" }],
    ["circle", { height: 50, circle: true, radius: "sm" }],
    ["hidden, no animation", { visible: false, animate: false }],
    ["style props", { mt: 6, className: "extra" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Skeleton(h, props as any).children("c"), m(MSkeleton, props, "c")))
  }
})

describe("Indicator parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label color size", { label: "3", color: "red", size: 16, radius: "sm" }],
    ["inline processing border", { inline: true, processing: true, withBorder: true }],
    ["disabled", { disabled: true }],
    ["zIndex", { zIndex: 5 }],
    ["autoContrast", { color: "yellow.2", autoContrast: true, label: "x" }],
    ...(["bottom-end", "bottom-start", "top-start", "bottom-center", "top-center", "middle-center", "middle-end", "middle-start"]
      .map((position): [string, Record<string, unknown>] => [position, { position, offset: 7 }])),
    ["style props", { mt: 6, className: "extra" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Indicator(h, props as any).children("c"), m(MIndicator, props, "c")))
  }
})

describe("Burger parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["opened", { opened: true }],
    ["color size line", { color: "red", size: "lg", lineSize: 2 }],
    ["numeric size", { size: 30 }],
    ["transition", { transitionDuration: 0, transitionTimingFunction: "linear" }],
    ["aria-label", { "aria-label": "Toggle navigation" }],
    ["style props", { mt: 6, className: "extra" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParityDropping((h) => Burger(h, props as any), m(MBurger, props), ["color"]))
  }
})

describe("ColorSwatch parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { color: "#ff0000" }],
    ["size radius", { color: "rgba(0, 0, 0, 0.5)", size: 40, radius: "sm" }],
    ["without shadow", { color: "red", withShadow: false }],
    ["style props", { color: "red", mt: 6, className: "extra", classNames: { colorOverlay: "co" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => ColorSwatch(h, props as any).children("c"), m(MColorSwatch, props, "c")))
  }
  it.effect("as a button", () =>
    expectParity(
      (h) => ColorSwatch(h, { color: "red", onPress: "picked" as never, "aria-label": "Red" }),
      m(MColorSwatch, { component: "button", type: "button", color: "red", "aria-label": "Red" })
    ))
})

describe("Overlay parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["color opacity blur", { color: "#fff", backgroundOpacity: 0.3, blur: 4 }],
    ["opacity only", { backgroundOpacity: 0.85 }],
    ["color only", { color: "#ff0000" }],
    ["gradient radius zIndex", { gradient: "linear-gradient(red, blue)", radius: "md", zIndex: 5 }],
    ["fixed center", { fixed: true, center: true }],
    ["style props", { mt: 6, className: "extra" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Overlay(h, props as any).children("c"), m(MOverlay, props, "c")))
  }
})

describe("LoadingOverlay parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["visible", { visible: true }],
    ["hidden", { visible: false }],
    ["zIndex, loader and overlay props", {
      visible: true,
      zIndex: 1000,
      loaderProps: { color: "pink", type: "bars" },
      overlayProps: { radius: "sm", blur: 2, color: "#000" }
    }],
    ["style props", { visible: true, className: "extra", classNames: { overlay: "o", loader: "l" } }],
    ["unstyled", { visible: true, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => LoadingOverlay(h, props as any), m(MLoadingOverlay, props)))
  }
})

const Message = UiSchema.TaggedEnum({ ClickedBurger: {} })

const Nav = Html.component({
  name: "Nav",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Message
}).make({
  init: () => ({ opened: false }),
  update: ($) => ({ opened: !$.model.opened }),
  view: (h, model) =>
    h.div(
      Burger(h, { opened: model.opened, "aria-label": "Toggle navigation", onPress: Message.ClickedBurger() }),
      h.p.attr("role", "status").children(model.opened ? "open" : "closed")
    )
})

describe("Burger behaviour", () => {
  it.effect("a press sends onPress", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Nav, {})
      const burger = HtmlLocator.role("button", { name: "Toggle navigation" })
      s.click(burger)
        .expect(HtmlLocator.role("status")).toHaveText("open")
        .click(burger)
        .expect(HtmlLocator.role("status")).toHaveText("closed")
    }))
})
