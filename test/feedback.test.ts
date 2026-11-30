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
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { TestClock } from "effect/testing"
import { createElement } from "react"
import { Burger } from "../src/components/Burger.ts"
import { ColorSwatch } from "../src/components/ColorSwatch.ts"
import { Indicator } from "../src/components/Indicator.ts"
import { LoadingOverlay } from "../src/components/LoadingOverlay.ts"
import { Overlay } from "../src/components/Overlay.ts"
import { Skeleton } from "../src/components/Skeleton.ts"
import { expectParity, m } from "./parity.ts"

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
    ["style props", { mt: 6, className: "extra" }],
    ["numeric label", { label: 5 }],
    ["label above maxValue", { label: 120, maxValue: 99 }],
    ["label at maxValue", { label: 99, maxValue: 99 }],
    ["string label ignores maxValue", { label: "120", maxValue: 99 }],
    ["zero shown by default", { label: 0 }],
    ["zero hidden", { label: 0, showZero: false }],
    ["string zero hidden", { label: "0", showZero: false }],
    ["css size and numeric radius", { size: "1rem", radius: 0, label: "1" }],
    ["responsive style props", { m: { base: 2, md: 8 } }],
    [
      "Styles API",
      {
        classNames: { root: "r", indicator: "i" },
        styles: { indicator: { color: "red" } },
        attributes: { indicator: { "data-x": "1" } },
        unstyled: true,
        mod: { k: 1 }
      }
    ]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Indicator(h, props as any).children("c"), m(MIndicator, props, "c")))
  }
  it.effect("element label", () =>
    expectParity((h) => Indicator(h, { label: h.b("!") }).children("c"), m(MIndicator, { label: m("b", null, "!") }, "c")))
})

describe("Burger parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["opened", { opened: true }],
    ["color size line", { color: "red", size: "lg", lineSize: 2 }],
    ["numeric size", { size: 30 }],
    ["transition", { transitionDuration: 0, transitionTimingFunction: "linear" }],
    ["aria-label", { "aria-label": "Toggle navigation" }],
    ["style props", { mt: 6, className: "extra" }],
    ["disabled", { disabled: true }],
    ["css line size", { lineSize: "0.2rem", size: "3rem" }],
    ["responsive style props", { p: { base: 2, lg: 10 } }],
    [
      "Styles API",
      { classNames: { root: "r", burger: "b" }, styles: { burger: { color: "red" } }, attributes: { burger: { "data-x": "1" } }, unstyled: true }
    ]
  ]
  // Burger passes `color` through `...others` to the <button> (Mantine's bug).
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Burger(h, props as any), m(MBurger, props), { mantineQuirks: ["color"] }))
  }
  it.effect("children after the lines", () => expectParity((h) => Burger(h).children("menu"), m(MBurger, null, "menu")))
  it.effect("component builder", () =>
    expectParity((h) => Burger(h, { component: h.a.attr("href", "#nav") }), m(MBurger, { component: "a", href: "#nav" })))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => Burger(h, { renderRoot: (root) => root.attr("data-wrapped", "true") }),
      m(MBurger, { renderRoot: (props: object) => createElement("button", { ...props, "data-wrapped": "true" }) })
    ))
})

describe("ColorSwatch parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { color: "#ff0000" }],
    ["size radius", { color: "rgba(0, 0, 0, 0.5)", size: 40, radius: "sm" }],
    ["without shadow", { color: "red", withShadow: false }],
    ["style props", { color: "red", mt: 6, className: "extra", classNames: { colorOverlay: "co" } }],
    ["css size, numeric radius", { color: "blue", size: "2rem", radius: 0 }],
    ["string size", { color: "blue", size: "md" }],
    ["responsive style props", { color: "blue", m: { base: 1, xl: 4 } }],
    [
      "Styles API",
      {
        color: "teal",
        classNames: { root: "r", alphaOverlay: "a", shadowOverlay: "s", childrenOverlay: "c" },
        styles: { colorOverlay: { opacity: "0.5" } },
        attributes: { root: { "data-x": "1" }, childrenOverlay: { "data-c": "2" } },
        unstyled: true
      }
    ]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => ColorSwatch(h, props as any).children("c"), m(MColorSwatch, props, "c")))
  }
  it.effect("component builder", () =>
    expectParity(
      (h) => ColorSwatch(h, { color: "red", component: h.a.attr("href", "#red") }),
      m(MColorSwatch, { component: "a", href: "#red", color: "red" })
    ))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => ColorSwatch(h, { color: "red", renderRoot: (root) => root.attr("data-wrapped", "true") }),
      m(MColorSwatch, { color: "red", renderRoot: (props: object) => createElement("div", { ...props, "data-wrapped": "true" }) })
    ))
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
    ["style props", { mt: 6, className: "extra" }],
    ["numeric blur and radius", { blur: "1rem", radius: 0, backgroundOpacity: 0 }],
    ["responsive style props", { inset: { base: 0, md: 10 } }],
    ["Styles API", { classNames: { root: "r" }, styles: { root: { color: "red" } }, attributes: { root: { "data-x": "1" } }, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Overlay(h, props as any).children("c"), m(MOverlay, props, "c")))
  }
  it.effect("component tag", () =>
    expectParity((h) => Overlay(h, { component: "section" }).children("c"), m(MOverlay, { component: "section" }, "c")))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => Overlay(h, { renderRoot: (root) => root.attr("data-wrapped", "true") }).children("c"),
      m(MOverlay, { renderRoot: (props: object) => createElement("div", { ...props, "data-wrapped": "true" }) }, "c")
    ))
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
    ["unstyled", { visible: true, unstyled: true }],
    ["fade with a duration, entered", { visible: true, transitionProps: { transition: "fade", duration: 200 } }],
    ["pop, entered", { visible: true, transitionProps: { transition: "pop", duration: 100, timingFunction: "linear" } }],
    ["hidden with a duration", { visible: false, transitionProps: { duration: 200 } }],
    ["hidden, keepMounted", { visible: false, transitionProps: { duration: 200, keepMounted: true, keepMountedMode: "display-none" } }],
    ["overlay className and style", { visible: true, overlayProps: { className: "oc", style: { margin: "1px" } }, loaderProps: { className: "lc" } }],
    ["responsive style props", { visible: true, p: { base: 2, sm: 6 } }]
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

const OverlayMessage = UiSchema.TaggedEnum({ ClickedSave: {}, EnteredOverlay: {}, ExitedOverlay: {} })

const Form = Html.component({
  name: "Form",
  model: Schema.Struct({ saving: Schema.Boolean, log: Schema.String }),
  message: OverlayMessage
}).make({
  init: () => ({ saving: false, log: "" }),
  update: ($, message) =>
    OverlayMessage.match(message, {
      ClickedSave: () => $.evolve({ saving: (saving) => !saving }),
      EnteredOverlay: () => $.evolve({ log: (log) => log + "entered;" }),
      ExitedOverlay: () => $.evolve({ log: (log) => log + "exited;" })
    }),
  view: (h, model) =>
    h.div(
      LoadingOverlay(h, {
        visible: model.saving,
        transitionProps: { duration: 0 },
        onEntered: OverlayMessage.EnteredOverlay(),
        onExited: OverlayMessage.ExitedOverlay()
      }),
      h.button.attr("type", "button").on("click", OverlayMessage.ClickedSave()).children("Save"),
      h.output.attr("aria-label", "log").children(model.log)
    )
})

it.layer(TestHost.layer(), { buildPerTest: true })("LoadingOverlay behaviour", (it) => {
  it.effect("shows while visible and reports the transition's events", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Form, {})
      const root = Locator.className("mantine-LoadingOverlay-root")
      yield* play.expect(root).toHaveCount(0)
      yield* play.click(HtmlLocator.role("button", { name: "Save" }))
      yield* play.expect(root).toHaveCount(1)
      yield* play.expect(HtmlLocator.label("log")).toHaveText("entered;")
      yield* play.click(HtmlLocator.role("button", { name: "Save" }))
      yield* play.expect(root).toHaveCount(0)
      yield* play.expect(HtmlLocator.label("log")).toHaveText("entered;exited;")
      yield* TestClock.adjust("1 millis")
    }))
})
