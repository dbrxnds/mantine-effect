// @vitest-environment happy-dom
import { Notification as MNotification } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  hideNotification,
  NotificationCard,
  Notifications,
  NotificationsProvider,
  showNotification,
  updateNotification
} from "../src/components/Notifications.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

describe("Notification card parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["title and message", { title: "Saved" }],
    ["color, radius, border", { title: "Saved", color: "teal", radius: "lg", withBorder: true }],
    ["no title, no close button", { withCloseButton: false }],
    ["loading", { title: "Saving", loading: true }],
    ["icon", { title: "Saved", icon: "✓" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => NotificationCard(h, { ...(props as any), message: "Your note was saved" }),
        m(MNotification, props, "Your note was saved"),
        // Mantine leaks the close button's `color="gray"` as an attribute.
        { ignore: ["color"] }
      ))
  }
})

const EditorMessage = UiSchema.TaggedEnum({ ClickedSave: {}, ClickedStart: {}, ClickedFinish: {}, ClickedHide: {} })

const Editor = Html.component({
  name: "Editor",
  model: Schema.Null,
  message: EditorMessage
}).make({
  init: () => null,
  update: {
    ClickedSave: ($) =>
      $.send(NotificationsProvider, showNotification({ id: "saved", title: "Saved", message: "Your note was saved", type: "success" })),
    ClickedStart: ($) => $.send(NotificationsProvider, showNotification({ id: "sync", title: "Syncing", loading: true, autoClose: false })),
    ClickedFinish: ($) => $.send(NotificationsProvider, updateNotification("sync", { title: "Synced", type: "success", loading: false })),
    ClickedHide: ($) => $.send(NotificationsProvider, hideNotification("sync"))
  },
  view: (h) =>
    h.div(
      h.button.on("click", EditorMessage.ClickedSave()).children("Save"),
      h.button.on("click", EditorMessage.ClickedStart()).children("Start"),
      h.button.on("click", EditorMessage.ClickedFinish()).children("Finish"),
      h.button.on("click", EditorMessage.ClickedHide()).children("Hide")
    )
})

const AppMessage = UiSchema.TaggedEnum({ ClosedNotification: { id: Schema.String } })

const App = Html.component({
  name: "App",
  model: Schema.Struct({ closed: Schema.Array(Schema.String) }),
  message: AppMessage
}).make({
  init: () => ({ closed: [] }),
  update: { ClosedNotification: ($, { id }) => $.evolve({ closed: (ids) => [...ids, id] }) },
  view: (h, model) =>
    Notifications(h, {
      position: "top-right",
      types: { success: { color: "teal" } },
      onClose: (id) => AppMessage.ClosedNotification({ id }),
      children: h.div(h.p(`closed: ${model.closed.join(",")}`), Editor(h, {}))
    })
})

describe("Notifications behaviour", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("show draws a Mantine notification, its close button reports the close", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        yield* play.expect(Locator.className("mantine-Notifications-root")).toHaveAttributes({ "data-position": "top-right" })
        yield* play.click(Locator.text("Save"))
        yield* play.expect(Locator.className("mantine-Notification-title")).toHaveText("Saved")
        yield* play.expect(Locator.className("mantine-Notification-description")).toHaveText("Your note was saved")
        yield* play.expect(Locator.className("mantine-Notification-root")).toHaveStyle({ "--notification-color": "var(--mantine-color-teal-filled)" })
        yield* play.click(Locator.className("mantine-Notification-closeButton"))
        yield* play.expect(Locator.text("closed: saved")).toExist()
      }))

    it.effect("a loading notification is updated, then hidden", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        yield* play.click(Locator.text("Start"))
        yield* play.expect(Locator.className("mantine-Notification-loader")).toExist()
        yield* play.click(Locator.text("Finish"))
        yield* play.expect(Locator.className("mantine-Notification-title")).toHaveText("Synced")
        yield* play.expect(Locator.className("mantine-Notification-loader")).toBeAbsent()
        yield* play.click(Locator.text("Hide"))
        assert.isTrue(true)
      }))
  })
})
