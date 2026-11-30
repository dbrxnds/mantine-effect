// @vitest-environment happy-dom
import { Alert as MAlert, Notification as MNotification } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { Alert } from "../src/components/Alert.ts"
import { Notification } from "../src/components/Notification.ts"
import { expectParity, m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/** Parity, minus attributes Mantine leaks onto the DOM (Notification's close button gets `color="gray"`). */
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
    ["unstyled", { unstyled: true, withCloseButton: true }]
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
    ["unstyled", { unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParityDropping((h) => Notification(h, props as any).children("Body"), m(MNotification, props, "Body"), ["color"]))
  }
  it.effect("icon", () =>
    expectParityDropping(
      (h) => Notification(h, { icon: h.b("!"), title: "T" }).children("Body"),
      m(MNotification, { icon: m("b", null, "!"), title: "T" }, "Body"),
      ["color"]
    ))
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
