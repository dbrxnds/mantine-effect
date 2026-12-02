// @vitest-environment happy-dom
import { Notification as MNotification } from "@mantine/core"
import { notifications as mantineNotifications, Notifications as MNotifications } from "@mantine/notifications"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { describe, it } from "@effect/vitest"
import { Schema } from "effect"
import {
  cleanNotifications,
  hideNotification,
  type NotificationData,
  NotificationsProvider,
  showNotification,
  updateNotification
} from "../src/components/Notifications.ts"
import { ARIA_STATES, behaviorParity, click, hover, type Scenario, step, wait } from "./behavior.ts"
import { leave, press } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

describe("Notification behavior", () => {
  const card = (props: Props, steps: Scenario["steps"]): Scenario => ({
    initial: { closed: 0 },
    mantine: (s, set) =>
      m(MNotification, { title: "Saved", ...props, onClose: () => set("closed")((s.closed as number) + 1) }, "Your note was saved"),
    port: (M, h, s, set) =>
      M.Notification(h, { title: "Saved", ...(props as any), onClose: set("closed")((s.closed as number) + 1) }).children(
        "Your note was saved"
      ),
    steps,
    keep: ARIA_STATES
  })

  it.live("the close button reaches the caller", () =>
    behaviorParity(card({}, [press(".mantine-Notification-closeButton"), press(".mantine-Notification-closeButton")])))

  it.live("withCloseButton: false", () => behaviorParity(card({ withCloseButton: false }, [wait(10)])))

  it.live("loading", () => behaviorParity(card({ loading: true }, [press(".mantine-Notification-closeButton")])))
})

/**
 * A component under the port's provider that posts on a press, as an app's
 * component does (`$.send(NotificationsProvider, ...)`, Notifications.ts'
 * header). Mantine's side calls its store's `notifications.*` from the
 * press handler.
 */
const PosterMessage = UiSchema.TaggedEnum({
  ClickedShow: { index: Schema.Number },
  ClickedHide: { id: Schema.String },
  ClickedUpdate: { id: Schema.String },
  ClickedClean: {}
})

const shown = (index: number, extra: NotificationData = {}): NotificationData => ({
  id: `n${index}`,
  title: `Title ${index}`,
  message: `Message ${index}`,
  ...extra
})

const posterFor = (extra: NotificationData) =>
  Html.component({ name: "Poster", model: Schema.Null, message: PosterMessage }).make({
    init: () => null,
    update: {
      ClickedShow: ($, { index }) => $.send(NotificationsProvider, showNotification(shown(index, extra))),
      ClickedHide: ($, { id }) => $.send(NotificationsProvider, hideNotification(id)),
      ClickedUpdate: ($, { id }) => $.send(NotificationsProvider, updateNotification({ id, title: "Updated", message: "Changed" })),
      ClickedClean: ($) => $.send(NotificationsProvider, cleanNotifications())
    },
    view: (h) =>
      h.div.class("controls").children(
        [0, 1, 2, 3].map((index) => h.button.class(`show${index}`).on("click", PosterMessage.ClickedShow({ index })).children(`Show ${index}`)),
        h.button.class("hide").on("click", PosterMessage.ClickedHide({ id: "n0" })).children("Hide"),
        h.button.class("update").on("click", PosterMessage.ClickedUpdate({ id: "n0" })).children("Update"),
        h.button.class("clean").on("click", PosterMessage.ClickedClean()).children("Clean")
      )
  })

const notificationsScenario = (props: Props, steps: Scenario["steps"], extra: NotificationData = {}): Scenario => {
  const Poster = posterFor(extra)
  return {
    initial: {},
    mantine: () =>
      m(
        "div",
        { style: { display: "contents" } },
        m(
          "div",
          { className: "controls" },
          ...[0, 1, 2, 3].map((index) =>
            m("button", { key: index, className: `show${index}`, onClick: () => mantineNotifications.show(shown(index, extra) as any) }, `Show ${index}`)
          ),
          m("button", { className: "hide", onClick: () => mantineNotifications.hide("n0") }, "Hide"),
          m("button", { className: "update", onClick: () => mantineNotifications.update({ id: "n0", title: "Updated", message: "Changed" }) }, "Update"),
          m("button", { className: "clean", onClick: () => mantineNotifications.clean() }, "Clean")
        ),
        m(MNotifications, {
          withinPortal: false,
          ...props
        })
      ),
    port: (M, h) =>
      M.Notifications(h, { withinPortal: false, ...(props as any), children: Poster(h, {}) }),
    steps: [step("reset Mantine's store", (_root, side) => {
      if (side === "mantine") {
        mantineNotifications.clean()
        mantineNotifications.cleanQueue()
      }
    }), wait(300), ...steps],
    compareInitial: false,
    // The provider's own `display: contents` wrapper around the app and the roots (Notifications.ts'
    // header), and the card's close button `type`, which the kit's CloseButton writes.
    project: { unwrap: (node) => node.attrs.style === "display: contents" },
    keep: ARIA_STATES
  }
}

// Transition durations are Mantine's (250ms) unless the theme's reduced motion takes them away;
// the waits leave room on a busy machine.
describe("Notifications behavior", () => {
  it.live("show, then the close button hides it", () =>
    behaviorParity(notificationsScenario({ autoClose: false }, [click(".show0"), wait(400), press(".mantine-Notification-closeButton"), wait(600)])))

  it.live("hide and update by id", () =>
    behaviorParity(notificationsScenario({ autoClose: false }, [click(".show0"), click(".show1"), wait(400), click(".update"), wait(100), click(".hide"), wait(600)])))

  it.live("clean removes every one", () =>
    behaviorParity(notificationsScenario({ autoClose: false }, [click(".show0"), click(".show1"), wait(400), click(".clean"), wait(600)])))

  it.live("limit queues the rest, a close promotes the next", () =>
    behaviorParity(notificationsScenario({ autoClose: false, limit: 2 }, [
      click(".show0"),
      click(".show1"),
      click(".show2"),
      wait(400),
      click(".hide"),
      wait(600)
    ])))

  it.live("autoClose hides it after its delay", () =>
    behaviorParity(notificationsScenario({ autoClose: 600 }, [click(".show0"), wait(200), wait(1200)])))

  it.live("hovering pauses autoClose, leaving restarts it", () =>
    behaviorParity(notificationsScenario({ autoClose: 500 }, [
      click(".show0"),
      wait(100),
      hover(".mantine-Notification-root"),
      wait(700),
      leave(".mantine-Notification-root"),
      wait(100),
      wait(1000)
    ])), 15_000)

  it.live("a notification's own autoClose: false", () =>
    behaviorParity(notificationsScenario({ autoClose: 300 }, [click(".show0"), wait(900)], { autoClose: false })))

  it.live("withCloseButton: false on the notification", () =>
    behaviorParity(notificationsScenario({ autoClose: false }, [click(".show0"), wait(300)], { withCloseButton: false })))
})
