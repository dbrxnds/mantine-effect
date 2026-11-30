// @vitest-environment happy-dom
import { Modal as MModal } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { DialogEvents, Dialog } from "@effect/ui-kit"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  ModalRoot,
  ModalTitle
} from "../src/components/Modal.ts"
import type { NormalNode } from "./parity.ts"
import { m, renderEffect } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

// Mantine with `withinPortal: false` renders RemoveScroll's bare `<div>` around the root.
const bare = (node: NormalNode) => node.tag === "div" && Object.keys(node.attrs).length === 0
const noop = () => {}
const base = { opened: true, onClose: noop, withinPortal: false, transitionProps: { duration: 0 } }

describe("Modal parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default with title", { title: "Settings" }],
    ["no title", {}],
    ["no close button, no overlay", { title: "T", withCloseButton: false, withOverlay: false }],
    ["size, radius, centered", { title: "T", size: "lg", radius: "md", centered: true }],
    ["full screen", { title: "T", fullScreen: true }],
    ["offsets, zIndex, shadow, padding", { title: "T", yOffset: 40, xOffset: "2vw", zIndex: 500, shadow: "xl", padding: "lg" }],
    ["overlay props", { title: "T", overlayProps: { backgroundOpacity: 0.55, blur: 3 } }],
    ["numeric size and style props", { title: "T", size: 300, className: "mine", mt: "md" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Modal(h, { ...(props as any), opened: true, children: "Body" }),
        m(MModal, { ...base, ...props }, "Body"),
        { unwrapMantine: bare, tags: { section: "div" } }
      ))
  }

  it.effect("compound parts", () =>
    expectOverlayParity(
      (h) =>
        ModalRoot(h, {
          opened: true,
          size: "sm",
          children: (modal) => [
            ModalOverlay(modal),
            ModalContent(modal).children(
              ModalHeader(modal).children(ModalTitle(modal).children("Title"), ModalCloseButton(modal)),
              ModalBody(modal).children("Body")
            )
          ]
        }),
      m(
        MModal.Root,
        { ...base, size: "sm" },
        m(MModal.Overlay),
        m(
          MModal.Content,
          null,
          m(MModal.Header, null, m(MModal.Title, null, "Title"), m(MModal.CloseButton)),
          m(MModal.Body, null, "Body")
        )
      ),
      { unwrapMantine: bare, tags: { section: "div" } }
    ))

  // Declared divergence: Mantine keeps an empty root while closed, the kit's
  // portal (the root) isn't rendered unless `keepMounted`.
  it.effect("closed renders nothing", () =>
    Effect.map(renderEffect((h) => Modal(h, { opened: false, title: "T", children: "Body" })), (html) =>
      assert.notInclude(html, "mantine-Modal")))
})

describe("Modal ids and ARIA", () => {
  it.effect("the dialog is labelled by its title and described by its body", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, {})
      s.expect(Locator.className("mantine-Modal-content")).toHaveAttributes({
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "settings-title",
        "aria-describedby": "settings-body"
      })
        .expect(Locator.className("mantine-Modal-title")).toHaveAttributes({ id: "settings-title" })
    }))
})

// The caller owns `opened`; every close request comes back as `onClose`.
const SettingsMessage = UiSchema.TaggedEnum({
  RequestedCloseSettings: {},
  SettledSettings: {}
})

const Settings = Html.component({
  name: "Settings",
  props: Schema.Struct({ closeOnEscape: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ opened: Schema.Boolean, closes: Schema.Number }),
  message: SettingsMessage
}).make({
  init: () => ({ opened: true, closes: 0 }),
  update: {
    RequestedCloseSettings: ($) => $.evolve({ opened: false, closes: (n) => n + 1 }),
    SettledSettings: ($) => $.model
  },
  view: (h, model) =>
    h.div(
      h.p(`closes: ${model.closes}`),
      Modal(h, {
        id: "settings",
        opened: model.opened,
        onClose: SettingsMessage.RequestedCloseSettings(),
        closeOnEscape: h.props.closeOnEscape,
        title: "Settings",
        children: "Body"
      })
    )
})

describe("Modal behaviour", () => {
  it.effect("Escape asks to close, and the caller closes it", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, {})
      s.expect(Locator.className("mantine-Modal-content")).toExist()
        .childEmit(Dialog, DialogEvents.RequestedClose({ reason: "escape-key" }))
        .expect(Locator.text("closes: 1")).toExist()
        .expect(Locator.className("mantine-Modal-content")).toBeAbsent()
    }))

  it.effect("closeOnEscape: false ignores Escape, the close button still closes", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, { closeOnEscape: false })
      s.childEmit(Dialog, DialogEvents.RequestedClose({ reason: "escape-key" }))
        .expect(Locator.text("closes: 0")).toExist()
        .childEmit(Dialog, DialogEvents.RequestedClose({ reason: "close-press" }))
        .expect(Locator.text("closes: 1")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("pressing the close button sends onClose", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Settings, {})
        yield* play.click(Locator.className("mantine-Modal-close"))
        yield* play.expect(Locator.text("closes: 1")).toExist()
        yield* play.expect(Locator.className("mantine-Modal-content")).toBeAbsent()
        assert.isTrue(true)
      }))
  })
})
