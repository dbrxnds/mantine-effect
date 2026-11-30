// @vitest-environment happy-dom
import { Alert as MAlert, Notification as MNotification } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Alert } from "../src/components/Alert.ts"
import { Notification } from "../src/components/Notification.ts"
import { expectParity, m } from "./parity.ts"

describe("Alert parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["title", { title: "Heads up" }],
    ["filled red radius", { variant: "filled", color: "red", radius: "lg", title: "T" }],
    ["outline", { variant: "outline", color: "grape.3" }],
    ["white", { variant: "white" }],
    ["autoContrast", { variant: "filled", color: "yellow.2", autoContrast: true }],
    ["close button", { title: "T", withCloseButton: true, closeButtonLabel: "Dismiss" }],
    ["role and id", { role: "status", id: "my-alert", title: "T" }],
    ["style props", { mt: "md", className: "extra", style: { opacity: 0.5 }, classNames: { title: "t" } }],
    ["unstyled", { unstyled: true, withCloseButton: true }],
    ["light, transparent, default", { variant: "transparent", color: "lime" }],
    ["default variant", { variant: "default" }],
    ["css color, numeric radius", { color: "#00ff88", radius: 0 }],
    ["responsive style props", { p: { base: "xs", lg: "xl" } }],
    [
      "Styles API",
      {
        title: "T",
        withCloseButton: true,
        classNames: { root: "r", wrapper: "w", body: "b", title: "t", label: "l", message: "m", closeButton: "c" },
        styles: { message: { color: "red" }, closeButton: { margin: "1px" } },
        attributes: { root: { "data-x": "1" }, closeButton: { "data-c": "2" }, label: { "data-l": "3" } }
      }
    ]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Alert(h, props as any).children("Body"), m(MAlert, props, "Body")))
  }
  it.effect("no children", () => expectParity((h) => Alert(h, { title: "Only title" }), m(MAlert, { title: "Only title" })))
  it.effect("icon", () =>
    expectParity((h) => Alert(h, { icon: h.b("!"), title: "T" }).children("Body"), m(MAlert, { icon: m("b", null, "!"), title: "T" }, "Body")))
})

describe("Notification parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["title color radius", { title: "Saved", color: "teal", radius: "lg" }],
    ["css color", { color: "#123456" }],
    ["border no close", { withBorder: true, withCloseButton: false }],
    ["loading", { loading: true, color: "red", title: "T" }],
    ["loading with loaderProps", { loading: true, loaderProps: { type: "bars" } }],
    ["close button props", { closeButtonProps: { "aria-label": "Hide", size: "sm" } }],
    ["style props", { mt: "md", className: "extra", role: "status", classNames: { title: "t" } }],
    ["unstyled", { unstyled: true }],
    ["loaderProps className and style win over the loader's", {
      loading: true,
      classNames: { loader: "l" },
      loaderProps: { className: "own", style: { margin: "2px" }, size: "xs" }
    }],
    ["loading hides the icon", { loading: true, icon: "!" }],
    ["responsive style props", { m: { base: 2, md: 10 } }],
    [
      "Styles API",
      {
        title: "T",
        classNames: { root: "r", icon: "i", body: "b", title: "t", description: "d", closeButton: "c" },
        styles: { description: { color: "red" }, closeButton: { margin: "1px" } },
        attributes: { root: { "data-x": "1" }, closeButton: { "data-c": "2" } },
        icon: "!"
      }
    ]
  ]
  // Notification gives its CloseButton `color: "gray"`, which Mantine leaks onto the <button> (its bug).
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Notification(h, props as any).children("Body"), m(MNotification, props, "Body"), { mantineQuirks: ["color"] }))
  }
  it.effect("icon", () =>
    expectParity(
      (h) => Notification(h, { icon: h.b("!"), title: "T" }).children("Body"),
      m(MNotification, { icon: m("b", null, "!"), title: "T" }, "Body"), { mantineQuirks: ["color"] }))
})

const Message = UiSchema.TaggedEnum({ ClickedDismissAlert: {}, ClickedDismissNotification: {} })

const Feedback = Html.component({
  name: "Feedback",
  model: Schema.Struct({ alert: Schema.Boolean, notification: Schema.Boolean }),
  message: Message
}).make({
  init: () => ({ alert: true, notification: true }),
  update: ($, message) =>
    message._tag === "ClickedDismissAlert" ? { ...$.model, alert: false } : { ...$.model, notification: false },
  view: (h, model) =>
    h.div(
      model.alert &&
        Alert(h, {
          title: "Heads up",
          withCloseButton: true,
          closeButtonLabel: "Dismiss alert",
          onClose: Message.ClickedDismissAlert()
        }).children("Alert body"),
      model.notification &&
        Notification(h, {
          title: "Saved",
          closeButtonProps: { "aria-label": "Dismiss notification" },
          onClose: Message.ClickedDismissNotification()
        }).children("Notification body")
    )
})

describe("close buttons", () => {
  it.effect("Alert's close button sends onClose", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Feedback, {})
      s.expect(HtmlLocator.role("alert", { name: "Heads up" })).toExist()
        .click(HtmlLocator.role("button", { name: "Dismiss alert" }))
        .expect(Locator.text("Alert body")).toHaveCount(0)
        .expect(Locator.text("Notification body")).toExist()
    }))
  it.effect("Notification's close button sends onClose", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Feedback, {})
      s.click(HtmlLocator.role("button", { name: "Dismiss notification" }))
        .expect(Locator.text("Notification body")).toHaveCount(0)
        .expect(Locator.text("Alert body")).toExist()
    }))
})
