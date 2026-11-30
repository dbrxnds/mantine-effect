// @vitest-environment happy-dom
import { Drawer as MDrawer } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Dialog, DialogEvents } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  DrawerRoot,
  DrawerTitle
} from "../src/components/Drawer.ts"
import type { NormalNode } from "./parity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

const bare = (node: NormalNode) => node.tag === "div" && Object.keys(node.attrs).length === 0
const base = { opened: true, onClose: () => {}, withinPortal: false, transitionProps: { duration: 0 } }
const options = { unwrapMantine: bare, tags: { section: "div" } }

describe("Drawer parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default with title", { title: "Navigation" }],
    ["right, size, radius", { title: "T", position: "right", size: "xl", radius: "md" }],
    ["top with offset", { title: "T", position: "top", offset: 8, size: 200 }],
    ["bottom, no header, no overlay", { position: "bottom", withCloseButton: false, withOverlay: false }],
    ["overlay props, zIndex", { title: "T", zIndex: 1000, overlayProps: { color: "#fff", backgroundOpacity: 0.3 } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Drawer(h, { ...(props as any), opened: true, children: "Body" }),
        m(MDrawer, { ...base, ...props }, "Body"),
        options
      ))
  }

  it.effect("compound parts", () =>
    expectOverlayParity(
      (h) =>
        DrawerRoot(h, {
          opened: true,
          position: "right",
          children: (drawer) => [
            DrawerOverlay(drawer),
            DrawerContent(drawer).children(
              DrawerHeader(drawer).children(DrawerTitle(drawer).children("Title"), DrawerCloseButton(drawer)),
              DrawerBody(drawer).children("Body")
            )
          ]
        }),
      m(
        MDrawer.Root,
        { ...base, position: "right" },
        m(MDrawer.Overlay),
        m(
          MDrawer.Content,
          null,
          m(MDrawer.Header, null, m(MDrawer.Title, null, "Title"), m(MDrawer.CloseButton)),
          m(MDrawer.Body, null, "Body")
        )
      ),
      options
    ))
})

const NavMessage = UiSchema.TaggedEnum({ RequestedCloseNav: {} })

const Nav = Html.component({
  name: "Nav",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: NavMessage
}).make({
  init: () => ({ opened: true }),
  update: { RequestedCloseNav: ($) => $.evolve({ opened: false }) },
  view: (h, model) =>
    Drawer(h, { opened: model.opened, onClose: NavMessage.RequestedCloseNav(), title: "Navigation", children: "Links" })
})

describe("Drawer behaviour", () => {
  it.effect("an outside press asks to close", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Nav, {})
      s.childEmit(Dialog, DialogEvents.RequestedClose({ reason: "outside-press" }))
        .expect(Locator.className("mantine-Drawer-content")).toBeAbsent()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the close button sends onClose", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Nav, {})
        yield* play.click(Locator.className("mantine-Drawer-close"))
        yield* play.expect(Locator.className("mantine-Drawer-content")).toBeAbsent()
      }))
  })
})
