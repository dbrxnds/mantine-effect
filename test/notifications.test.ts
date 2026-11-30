// @vitest-environment happy-dom
import {
  createNotificationsStore,
  notifications as mantineNotifications,
  Notifications as MNotifications
} from "@mantine/notifications"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html, HtmlCommand } from "@effect/ui/html"
import { HtmlPlay, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  cleanNotifications,
  cleanNotificationsQueue,
  getAutoClose,
  hideNotification,
  type NotificationData,
  notifications,
  Notifications,
  type NotificationsEntry,
  type NotificationsOptions,
  NotificationsProvider,
  NotificationsProviderEvents,
  NotificationsProviderMessage,
  type NotificationsProviderModel,
  promiseNotification,
  showNotification,
  updateNotification,
  updateNotificationsState,
  WaitBeforeAutoClose,
  WaitBeforeCollapse,
  WaitBeforeHide,
  WaitBeforeSwipeReset,
  WaitForNotificationTransition
} from "../src/components/Notifications.ts"
import { DEFAULT_THEME, mergeMantineTheme } from "../src/core/theme.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

type Data = Record<string, unknown>

/**
 * Renders Mantine's `Notifications` (in place, with a store already holding
 * `shown`) and the port (seeded with the same notifications) on the server,
 * and compares the six roots. The port's roots sit in its `display: contents`
 * wrapper (a declared divergence), which is unwrapped here.
 */
const expectNotificationsParity = (
  props: Data,
  shown: ReadonlyArray<Data>,
  port: {
    readonly shown?: ReadonlyArray<Data>
    readonly options?: Partial<NotificationsOptions<never>>
    readonly theme?: Data
  } = {}
) =>
  Effect.gen(function*() {
    const store = createNotificationsStore()
    store.setState({
      ...store.getState(),
      limit: (props.limit as number | undefined) ?? 5,
      defaultPosition: (props.position as any) ?? "bottom-right"
    })
    for (const notification of shown) mantineNotifications.show(notification as any, store)
    const portHtml = yield* renderEffect((h) =>
      Notifications(h, {
        withinPortal: false,
        ...(port.theme === undefined ? {} : { theme: mergeMantineTheme(DEFAULT_THEME, port.theme as any) }),
        ...(props as any),
        ...port.options,
        initialNotifications: (port.shown ?? shown) as any
      })
    )
    const mantineHtml = renderMantine(m(MNotifications, { store, withinPortal: false, ...props }), port.theme)
    const [wrapper] = normalizeEffect(portHtml) as ReadonlyArray<NormalNode>
    try {
      assert.deepStrictEqual(wrapper!.attrs, { style: { display: "contents" } })
      // Mantine leaks the close button's `color="gray"` as an attribute.
      assert.deepStrictEqual(wrapper!.children, normalizeMantine(mantineHtml, { dropAttributes: ["color"] }))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

const positions = ["top-left", "top-right", "top-center", "bottom-left", "bottom-right", "bottom-center"] as const

describe("Notifications parity (server render)", () => {
  it.effect("empty, default props", () => expectNotificationsParity({}, []))
  it.effect("one notification", () =>
    expectNotificationsParity({}, [{ id: "a", title: "Saved", message: "Your note was saved" }]))
  for (const position of positions) {
    it.effect(`default position ${position}`, () =>
      expectNotificationsParity({ position }, [{ id: "a", message: "One" }, { id: "b", message: "Two" }]))
  }
  it.effect("per-notification positions", () =>
    expectNotificationsParity(
      {},
      positions.map((position, index) => ({ id: `n${index}`, message: position, position }))
    ))
  it.effect("containerWidth, zIndex, notificationMaxHeight, transitionDuration", () =>
    Effect.gen(function*() {
      yield* expectNotificationsParity(
        { containerWidth: 320, zIndex: 1000, notificationMaxHeight: 120, transitionDuration: 400 },
        [{ id: "a", message: "One" }]
      )
      yield* expectNotificationsParity(
        { containerWidth: "50%", zIndex: "var(--z)", notificationMaxHeight: "10rem" },
        [{ id: "a", message: "One" }]
      )
    }))
  it.effect("color, radius, withBorder, title", () =>
    expectNotificationsParity({}, [
      { id: "a", title: "Saved", message: "Done", color: "teal", radius: "lg", withBorder: true },
      { id: "b", message: "Plain", color: "#ff0000", radius: 4 }
    ]))
  it.effect("loading, withCloseButton, allowClose", () =>
    expectNotificationsParity({}, [
      { id: "a", title: "Syncing", message: "Wait", loading: true, autoClose: false },
      { id: "b", message: "No close button", withCloseButton: false },
      { id: "c", message: "Can't close", allowClose: false }
    ]))
  it.effect("icon (rich content from `types`)", () =>
    expectNotificationsParity(
      {},
      [{ id: "a", title: "Saved", message: "Done", icon: "✓" }],
      {
        shown: [{ id: "a", title: "Saved", message: "Done", type: "check" }],
        options: { types: { check: { icon: "✓" } } }
      }
    ))
  it.effect("title and message from `types`", () =>
    expectNotificationsParity(
      {},
      [{ id: "a", title: "From type", message: "Body from type", color: "red" }],
      {
        shown: [{ id: "a", type: "error" }],
        options: { types: { error: { title: "From type", message: "Body from type", color: "red" } } }
      }
    ))
  it.effect("style, mod, role and variant of a notification", () =>
    expectNotificationsParity({}, [
      { id: "a", message: "Styled", style: { color: "red", opacity: 0.5, paddingTop: 12 } },
      { id: "b", message: "Mod", mod: { kind: "info" }, role: "status" }
    ]))
  it.effect("limit: the rest of a position wait in the queue, higher priority first", () =>
    expectNotificationsParity({ limit: 2 }, [
      { id: "a", message: "One" },
      { id: "b", message: "Two" },
      { id: "c", message: "Three", priority: 2 },
      { id: "d", message: "Four", position: "top-left" },
      { id: "e", message: "Five" }
    ]))
  it.effect("auto close progress, bottom and top, per notification and global", () =>
    Effect.gen(function*() {
      yield* expectNotificationsParity({ withAutoCloseProgress: true }, [
        { id: "a", message: "One" },
        { id: "b", message: "Two", autoCloseProgressPosition: "top", autoClose: 1500 },
        { id: "c", message: "No timer", autoClose: false },
        { id: "d", message: "Off", withAutoCloseProgress: false }
      ])
      yield* expectNotificationsParity({ autoCloseProgressPosition: "top", autoClose: false }, [
        { id: "a", message: "One", withAutoCloseProgress: true, autoClose: 3000 }
      ])
    }))
  it.effect("stacked layout: collapsed, newest in front", () =>
    expectNotificationsParity({ layout: "stacked" }, [
      { id: "a", message: "One" },
      { id: "b", message: "Two" },
      { id: "c", message: "Three", position: "top-right" },
      { id: "d", message: "Four", position: "top-right" },
      { id: "e", message: "Five", position: "top-right", priority: 1 }
    ]))
  it.effect("renderNotification, global and per type (null keeps the card)", () =>
    Effect.gen(function*() {
      const store = createNotificationsStore()
      mantineNotifications.show({ id: "a", message: "Custom", className: "mine", role: "status" } as any, store)
      mantineNotifications.show({ id: "b", message: "Card", renderNotification: null } as any, store)
      const portHtml = yield* renderEffect((h) =>
        Notifications(h, {
          withinPortal: false,
          renderNotification: (notification) => h.span.class("custom").children(notification.message),
          types: { card: { renderNotification: null } },
          initialNotifications: [
            { id: "a", message: "Custom", className: "mine", role: "status" },
            { id: "b", message: "Card", type: "card" }
          ]
        })
      )
      const mantineHtml = renderMantine(
        m(MNotifications, {
          store,
          withinPortal: false,
          renderNotification: (notification: Data) => m("span", { className: "custom" }, notification.message as string)
        })
      )
      const [wrapper] = normalizeEffect(portHtml) as ReadonlyArray<NormalNode>
      assert.deepStrictEqual(wrapper!.children, normalizeMantine(mantineHtml, { dropAttributes: ["color"] }))
    }))
  it.effect("Styles API: className, style, classNames, styles, attributes, unstyled", () =>
    Effect.gen(function*() {
      yield* expectNotificationsParity(
        {
          className: "notes",
          style: { padding: "4px" },
          classNames: { root: "r", notification: "n", progress: "p" },
          styles: { root: { margin: "1px" }, notification: { color: "blue" }, progress: { height: "2px" } },
          attributes: { root: { "data-r": "1" }, notification: { "data-n": "1" }, progress: { "data-p": "1" } },
          withAutoCloseProgress: true
        },
        [{ id: "a", message: "One" }]
      )
      yield* expectNotificationsParity({ unstyled: true }, [{ id: "a", message: "One" }])
    }))
  it.effect("theme: Notifications and Notification defaultProps", () =>
    expectNotificationsParity(
      {},
      [{ id: "a", message: "One" }],
      {
        theme: {
          components: {
            Notifications: { defaultProps: { position: "top-left", containerWidth: 300, zIndex: 900 } },
            Notification: { defaultProps: { radius: "xl", withBorder: true } }
          }
        }
      }
    ))
})

describe("Notifications className (Mantine's bug not copied)", () => {
  it.effect("a notification's className joins the notification class", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect((h) =>
        Notifications(h, { withinPortal: false, initialNotifications: [{ id: "a", message: "One", className: "mine" }] })
      )
      const root = /<div class="([^"]*)"[^>]*id="a"/.exec(html)?.[1] ?? ""
      assert.includeMembers(root.split(" "), ["mine", "m_5ed0edd0", "mantine-Notifications-notification"])
    }))
})

describe("Notifications in the top layer", () => {
  it.effect("withinPortal: each root is a manual popover with the popover box reset", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect((h) => Notifications(h, {}))
      const [wrapper] = normalizeEffect(html) as ReadonlyArray<NormalNode>
      const roots = wrapper!.children as ReadonlyArray<NormalNode>
      assert.strictEqual(roots.length, 6)
      for (const root of roots) {
        assert.strictEqual(root.attrs.popover, "manual")
        assert.strictEqual((root.attrs.style as Record<string, string>).margin, "0")
      }
      assert.strictEqual((roots[2]!.attrs.style as Record<string, string>).left, "auto")
      assert.strictEqual((roots[2]!.attrs.style as Record<string, string>).bottom, "auto")
      assert.strictEqual((roots[3]!.attrs.style as Record<string, string>).top, "auto")
    }))
})

// ---------------------------------------------------------------------------
// The provider's logic, as Stories
// ---------------------------------------------------------------------------

const P = NotificationsProvider as unknown as Parameters<typeof Story.make>[0]
type Steps = ReturnType<typeof Story.start>
const modelOf = (s: Steps) => s.model as unknown as NotificationsProviderModel
const drawnOf = (s: Steps) => modelOf(s).drawn.map((entry) => `${entry.key}=${entry.status}`)
const partsOf = (s: Steps, props: object = {}) =>
  Story.parts(NotificationsProvider, { model: s.model, props } as any) as unknown as {
    readonly positions: ReadonlyArray<{ readonly position: string; readonly notifications: ReadonlyArray<NotificationsEntry> }>
  }
const entryOf = (s: Steps, id: string, props: object = {}) =>
  partsOf(s, props).positions.flatMap((group) => group.notifications).find((entry) => entry.notification.id === id)!
const record = (s: Steps, id: string) =>
  [...modelOf(s).notifications, ...modelOf(s).queue].find((item) => item.id === id)!
const Msg = NotificationsProviderMessage
const Ev = NotificationsProviderEvents
const paint = (s: Steps) => s.resolve(HtmlCommand.WaitForPaint, undefined)

/** A provider that has mounted in the browser (its `Mounted` Subscription fired). */
const mounted = (props: object = {}) => {
  const s = Story.start(P, props as any)
  s.send(Msg.Mounted())
  return s
}

/** Shows a notification and lets its enter transition run to the end. */
const shown = (s: Steps, notification: NotificationData, duration = 250) => {
  s.send(Msg.RequestedShow({ notification }))
  const id = notification.id!
  s.emitted(Ev.Opened({ notification: record(s, id) }))
  const entry = modelOf(s).drawn.find((e) => e.notification.id === id)!
  paint(s)
  s.resolve(
    WaitForNotificationTransition.make({ key: entry.key, run: entry.run, duration }),
    Msg.CompletedWaitForNotificationTransition({ key: entry.key, run: entry.run })
  )
  return s
}

describe("NotificationsProvider", () => {
  it("show: enters (exited, painted, entering, entered) and reports Opened", () => {
    const s = mounted()
    s.send(showNotification({ id: "a", message: "One" }))
    s.emitted(Ev.Opened({ notification: record(s, "a") }))
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=exited"])
    // The exited styles paint first: opacity 0, collapsed, off to the right.
    assert.deepStrictEqual(entryOf(s, "a").status, "exited")
    paint(s)
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=entering"])
    s.resolve(WaitForNotificationTransition, Msg.CompletedWaitForNotificationTransition({ key: "bottom-right:a", run: 1 }))
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=entered"])
    // Its auto close started with Mantine's default 4000ms.
    assert.isTrue(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose" && (p.command.args as any).duration === 4000))
  })

  it("auto close: the timer hides it (Closed), it exits and is removed once the exit ends", () => {
    const s = shown(mounted(), { id: "a", message: "One" })
    s.resolve(WaitBeforeAutoClose, Msg.CompletedWaitBeforeAutoClose({ key: "bottom-right:a", cycle: 1 }))
    s.emitted(Ev.Closed({ notification: { id: "a", message: "One", sequence: 0 } }))
    assert.deepStrictEqual(modelOf(s).notifications, [])
    // Kept, exiting, until the transition ends.
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=exiting"])
    s.resolve(WaitForNotificationTransition, Msg.CompletedWaitForNotificationTransition({ key: "bottom-right:a", run: 2 }))
    assert.deepStrictEqual(drawnOf(s), [])
  })

  it("autoClose: per notification number or false, provider false, transitionDuration", () => {
    const s = mounted({ autoClose: false, transitionDuration: 100 })
    shown(s, { id: "a", message: "Stays" }, 100)
    shown(s, { id: "b", message: "Timed", autoClose: 1500 }, 100)
    const waits = s.pending.filter((p) => p.command.name === "WaitBeforeAutoClose").map((p) => p.command.args)
    assert.deepStrictEqual(waits, [{ key: "bottom-right:b", cycle: 1, duration: 1500 }])
    const t = mounted()
    shown(t, { id: "c", message: "Stays", autoClose: false })
    assert.isFalse(t.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
    assert.strictEqual(getAutoClose(4000, true), 4000)
    assert.strictEqual(getAutoClose(false, 200), 200)
  })

  it("no timer before the provider has mounted in the browser (server render)", () => {
    const s = Story.start(P, { initialNotifications: [{ id: "a", message: "One" }] } as any)
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=entered"])
    assert.isFalse(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
    s.send(Msg.Mounted())
    s.emitted(Ev.Opened({ notification: record(s, "a") }))
    assert.isTrue(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
  })

  it("limit: per position, the rest queued by priority, promoted when one hides", () => {
    const s = mounted({ limit: 2 })
    shown(s, { id: "a", message: "One" })
    shown(s, { id: "b", message: "Two" })
    s.send(showNotification({ id: "c", message: "Three" }))
    s.send(showNotification({ id: "d", message: "Four", priority: 1 }))
    // `d` outranks `b`: shown now, `b` exits to the queue.
    s.emitted(Ev.Opened({ notification: record(s, "d") }))
    assert.deepStrictEqual(modelOf(s).queue.map((item) => item.id), ["b", "c"])
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:d=exited", "bottom-right:a=entered", "bottom-right:b=exiting"])
    paint(s)
    // Another position has its own limit.
    shown(s, { id: "e", message: "Elsewhere", position: "top-left" })
    // Hiding `a` promotes `b`, which enters again.
    s.send(hideNotification("a"))
    s.emitted(Ev.Closed({ notification: { id: "a", message: "One", sequence: 0 } }), Ev.Opened({ notification: record(s, "b") }))
    assert.deepStrictEqual(modelOf(s).queue.map((item) => item.id), ["c"])
    assert.deepStrictEqual(
      drawnOf(s).filter((entry) => entry.startsWith("bottom")),
      ["bottom-right:d=entering", "bottom-right:a=exiting", "bottom-right:b=entering"]
    )
  })

  it("clean, cleanQueue and hide of a queued notification", () => {
    const s = mounted({ limit: 1 })
    shown(s, { id: "a", message: "One" })
    s.send(showNotification({ id: "b", message: "Two" }))
    s.send(showNotification({ id: "c", message: "Three" }))
    assert.deepStrictEqual(modelOf(s).queue.map((item) => item.id), ["b", "c"])
    s.send(hideNotification("b"))
    s.emitted(Ev.Closed({ notification: { id: "b", message: "Two", sequence: 1 } }))
    s.send(cleanNotificationsQueue())
    assert.deepStrictEqual(modelOf(s).queue, [])
    assert.deepStrictEqual(modelOf(s).notifications.map((item) => item.id), ["a"])
    // `clean` hides everything without onClose.
    s.send(cleanNotifications())
    assert.deepStrictEqual(modelOf(s).notifications, [])
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=exiting"])
  })

  it("update: merges data, moves positions, restarts the timer when autoClose changes", () => {
    const s = mounted()
    shown(s, { id: "a", title: "Saving", message: "Wait", loading: true, autoClose: false })
    assert.isFalse(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
    s.send(updateNotification({ id: "a", title: "Saved", loading: false, autoClose: 2000, color: "teal" }))
    assert.deepStrictEqual(
      { title: record(s, "a").title, loading: record(s, "a").loading, color: record(s, "a").color, message: record(s, "a").message },
      { title: "Saved", loading: false, color: "teal", message: "Wait" }
    )
    assert.deepStrictEqual(
      s.pending.filter((p) => p.command.name === "WaitBeforeAutoClose").map((p) => (p.command.args as any).duration),
      [2000]
    )
    // A new position: it leaves the old root and enters the new one.
    s.send(updateNotification({ id: "a", position: "top-center" }))
    s.emitted(Ev.Opened({ notification: record(s, "a") }))
    assert.deepStrictEqual(drawnOf(s), ["top-center:a=exited", "bottom-right:a=exiting"])
  })

  it("show with a shown id does nothing; without an id the provider names it", () => {
    const s = mounted()
    shown(s, { id: "a", message: "One" })
    s.send(showNotification({ id: "a", message: "Again" }))
    assert.strictEqual(record(s, "a").message, "One")
    s.send(showNotification({ message: "Anonymous" }))
    s.emitted(Ev.Opened({ notification: modelOf(s).notifications[1]! }))
    assert.strictEqual(modelOf(s).notifications[1]!.id, "mantine-n1")
  })

  it("promise: pending, then resolved or rejected (upsert)", () => {
    const s = mounted()
    const options = { id: "p", loading: { title: "Uploading", message: "Wait" }, success: { title: "Uploaded" } }
    s.send(promiseNotification.pending(options))
    s.emitted(Ev.Opened({ notification: record(s, "p") }))
    paint(s)
    assert.deepStrictEqual([record(s, "p").loading, record(s, "p").autoClose], [true, false])
    s.send(promiseNotification.resolved(options))
    assert.deepStrictEqual(
      [record(s, "p").loading, record(s, "p").color, record(s, "p").title, record(s, "p").autoClose],
      [false, "teal", "Uploaded", true]
    )
    assert.isTrue(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
    s.send(promiseNotification.rejected({ id: "q", loading: { message: "Wait" }, error: { message: "Failed" } }))
    s.emitted(Ev.Opened({ notification: record(s, "q") }))
    assert.deepStrictEqual([record(s, "q").color, record(s, "q").message], ["red", "Failed"])
    assert.strictEqual(notifications.show, showNotification)
  })

  it("updateState: replaces the list from the shared value", () => {
    const s = mounted({ limit: 1 })
    shown(s, { id: "a", message: "One" })
    s.send(showNotification({ id: "b", message: "Two" }))
    const shared = { notifications: modelOf(s).notifications, queue: modelOf(s).queue }
    s.send(updateNotificationsState([...shared.notifications, ...shared.queue].filter((item) => item.id !== "a")))
    s.emitted(Ev.Opened({ notification: record(s, "b") }))
    assert.deepStrictEqual(modelOf(s).notifications.map((item) => item.id), ["b"])
  })

  it("hover pauses every timer (pauseResetOnHover all) and restarts them in full on leave", () => {
    const s = mounted()
    shown(s, { id: "a", message: "One" })
    shown(s, { id: "b", message: "Two", position: "top-left" })
    s.send(Msg.EnteredNotification({ key: "bottom-right:a" }))
    assert.isFalse(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
    assert.deepStrictEqual(entryOf(s, "b").progress, undefined)
    s.send(Msg.LeftNotification({ key: "bottom-right:a" }))
    assert.deepStrictEqual(
      s.pending.filter((p) => p.command.name === "WaitBeforeAutoClose").map((p) => p.command.args),
      [{ key: "top-left:b", cycle: 2, duration: 4000 }, { key: "bottom-right:a", cycle: 2, duration: 4000 }]
    )
    // A stale timer (an earlier cycle) does nothing.
    s.send(Msg.CompletedWaitBeforeAutoClose({ key: "bottom-right:a", cycle: 1 }))
    assert.strictEqual(modelOf(s).notifications.length, 2)
  })

  it("pauseResetOnHover notification: only the hovered one pauses", () => {
    const s = mounted({ pauseResetOnHover: "notification" })
    shown(s, { id: "a", message: "One" })
    shown(s, { id: "b", message: "Two" })
    s.send(Msg.EnteredNotification({ key: "bottom-right:a" }))
    assert.deepStrictEqual(
      s.pending.filter((p) => p.command.name === "WaitBeforeAutoClose").map((p) => (p.command.args as any).key),
      ["bottom-right:b"]
    )
  })

  it("progress line: running while the timer runs, a new cycle on each restart", () => {
    const s = mounted({ withAutoCloseProgress: true })
    shown(s, { id: "a", message: "One", autoCloseProgressPosition: "top" })
    assert.deepStrictEqual(entryOf(s, "a", { withAutoCloseProgress: true }).progress, {
      running: true,
      cycle: 1,
      duration: 4000,
      position: "top"
    })
    s.send(Msg.EnteredNotification({ key: "bottom-right:a" }))
    assert.isFalse(entryOf(s, "a", { withAutoCloseProgress: true }).progress!.running)
    s.send(Msg.LeftNotification({ key: "bottom-right:a" }))
    assert.strictEqual(entryOf(s, "a", { withAutoCloseProgress: true }).progress!.cycle, 2)
  })

  it("close button: hides with Closed", () => {
    const s = shown(mounted(), { id: "a", message: "One" })
    s.send(Msg.ClickedClose({ key: "bottom-right:a" }))
    s.emitted(Ev.Closed({ notification: { id: "a", message: "One", sequence: 0 } }))
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=exiting"])
  })

  it("shown again while exiting: enters from where it is, Opened again", () => {
    const s = shown(mounted(), { id: "a", message: "One" })
    s.send(hideNotification("a"))
    s.emitted(Ev.Closed({ notification: { id: "a", message: "One", sequence: 0 } }))
    s.send(showNotification({ id: "a", message: "Back" }))
    s.emitted(Ev.Opened({ notification: record(s, "a") }))
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=entering"])
    // The exit's late result is stale.
    s.send(Msg.CompletedWaitForNotificationTransition({ key: "bottom-right:a", run: 2 }))
    assert.deepStrictEqual(drawnOf(s), ["bottom-right:a=entering"])
  })

  it("drag: follows the pointer, a short release goes back, a long one dismisses then hides", () => {
    const s = shown(mounted(), { id: "a", message: "One" })
    const key = "bottom-right:a"
    s.send(Msg.MeasuredNotification({ key, width: 400, height: 80 }))
    s.send(Msg.DraggedNotification({ key, movement: 60 }))
    assert.deepStrictEqual([entryOf(s, "a").offset, entryOf(s, "a").dragging], [60, true])
    assert.isFalse(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
    s.send(Msg.ReleasedNotification({ key, movement: 60, velocity: 0.1, direction: 1, tap: false, canceled: false }))
    assert.deepStrictEqual([entryOf(s, "a").offset, entryOf(s, "a").dragging], [0, false])
    assert.isTrue(s.pending.some((p) => p.command.name === "WaitBeforeAutoClose"))
    s.send(Msg.DraggedNotification({ key, movement: -150 }))
    s.send(Msg.ReleasedNotification({ key, movement: -150, velocity: 0.2, direction: -1, tap: false, canceled: false }))
    // Past 35% of the width: off to the left (width + 40), faded out.
    assert.deepStrictEqual([entryOf(s, "a").offset, entryOf(s, "a").dismissed], [-440, true])
    s.resolve(WaitBeforeHide, Msg.CompletedWaitBeforeHide({ key }))
    s.emitted(Ev.Closed({ notification: { id: "a", message: "One", sequence: 0 } }))
    assert.deepStrictEqual(drawnOf(s), [`${key}=exiting`])
  })

  it("drag: a fast flick dismisses, a tap doesn't", () => {
    const s = shown(mounted(), { id: "a", message: "One" })
    const key = "bottom-right:a"
    s.send(Msg.ReleasedNotification({ key, movement: 1, velocity: 0, direction: 0, tap: true, canceled: false }))
    assert.isFalse(entryOf(s, "a").dismissed)
    s.send(Msg.DraggedNotification({ key, movement: 20 }))
    s.send(Msg.ReleasedNotification({ key, movement: 20, velocity: 0.8, direction: 1, tap: false, canceled: false }))
    assert.deepStrictEqual([entryOf(s, "a").offset, entryOf(s, "a").dismissed], [480, true])
  })

  it("horizontal scroll while hovered: swipes, resets after 120ms, dismisses past the threshold", () => {
    const s = shown(mounted(), { id: "a", message: "One" })
    const key = "bottom-right:a"
    s.send(Msg.EnteredNotification({ key }))
    s.send(Msg.WheeledNotification({ key, deltaX: 10, deltaY: 30, fromDocument: false }))
    assert.strictEqual(entryOf(s, "a").offset, 0)
    s.send(Msg.WheeledNotification({ key, deltaX: 50, deltaY: 0, fromDocument: false }))
    assert.deepStrictEqual([entryOf(s, "a").offset, entryOf(s, "a").dragging], [-50, true])
    s.resolve(WaitBeforeSwipeReset, Msg.CompletedWaitBeforeSwipeReset({ key, run: 1 }))
    assert.deepStrictEqual([entryOf(s, "a").offset, entryOf(s, "a").dragging], [0, false])
    s.send(Msg.WheeledNotification({ key, deltaX: -200, deltaY: 0, fromDocument: false }))
    assert.deepStrictEqual([entryOf(s, "a").offset, entryOf(s, "a").dismissed], [480, true])
  })

  it("allowClose false and allowScrollDismiss false: no scroll dismissal", () => {
    const s = shown(mounted({ allowScrollDismiss: false }), { id: "a", message: "One" })
    s.send(Msg.EnteredNotification({ key: "bottom-right:a" }))
    s.send(Msg.WheeledNotification({ key: "bottom-right:a", deltaX: 500, deltaY: 0, fromDocument: false }))
    assert.isFalse(entryOf(s, "a").dismissed)
    const t = shown(mounted(), { id: "b", message: "Two", allowClose: false })
    t.send(Msg.EnteredNotification({ key: "bottom-right:b" }))
    t.send(Msg.WheeledNotification({ key: "bottom-right:b", deltaX: 500, deltaY: 0, fromDocument: false }))
    assert.isFalse(entryOf(t, "b").dismissed)
  })

  it("stacked: the ones behind are paused and collapsed, hover expands, 200ms after leaving it collapses", () => {
    const props = { layout: "stacked" }
    const s = mounted(props)
    shown(s, { id: "a", message: "One" })
    shown(s, { id: "b", message: "Two" })
    // Newest in front; `a` is behind, collapsed, its timer paused.
    assert.deepStrictEqual(entryOf(s, "b", props).stack, { index: 0, size: 2, expanded: false, offset: 0 })
    assert.deepStrictEqual(entryOf(s, "a", props).stack, { index: 1, size: 2, expanded: false, offset: 0 })
    assert.deepStrictEqual(
      s.pending.filter((p) => p.command.name === "WaitBeforeAutoClose").map((p) => (p.command.args as any).key),
      ["bottom-right:b"]
    )
    s.send(Msg.MeasuredNotification({ key: "bottom-right:b", width: 400, height: 70 }))
    s.send(Msg.EnteredGroup({ position: "bottom-right" }))
    assert.deepStrictEqual(modelOf(s).expanded, ["bottom-right"])
    // Expanded upwards (a bottom position): height + 16px gap.
    assert.deepStrictEqual(entryOf(s, "a", props).stack, { index: 1, size: 2, expanded: true, offset: -86 })
    s.send(Msg.LeftGroup({ position: "bottom-right" }))
    assert.deepStrictEqual(modelOf(s).expanded, ["bottom-right"])
    s.resolve(WaitBeforeCollapse, Msg.CompletedWaitBeforeCollapse({ position: "bottom-right" }))
    assert.deepStrictEqual(modelOf(s).expanded, [])
  })

  it("stacked: a touch press pins the stack open until a press outside", () => {
    const s = mounted({ layout: "stacked" })
    shown(s, { id: "a", message: "One" })
    s.send(Msg.PressedNotification({ key: "bottom-right:a", pointerType: "mouse" }))
    assert.strictEqual(modelOf(s).pinned, null)
    s.send(Msg.PressedNotification({ key: "bottom-right:a", pointerType: "touch" }))
    assert.strictEqual(modelOf(s).pinned, "bottom-right")
    assert.deepStrictEqual(modelOf(s).expanded, ["bottom-right"])
    s.send(Msg.PressedOutsideNotifications())
    assert.strictEqual(modelOf(s).pinned, null)
  })

  it("reduced motion: transitions take 1ms when the theme respects it", () => {
    const s = mounted({ respectReducedMotion: true })
    s.send(Msg.ChangedReducedMotion({ reduce: true }))
    s.send(showNotification({ id: "a", message: "One" }))
    s.emitted(Ev.Opened({ notification: record(s, "a") }))
    paint(s)
    assert.isTrue(s.pending.some((p) => p.command.name === "WaitForNotificationTransition" && (p.command.args as any).duration === 1))
  })

  it("subscriptions: mounted, props, and the reduced motion query when respected", () => {
    assert.strictEqual(Story.start(P, {} as any).subscriptions.length, 2)
    assert.strictEqual(Story.start(P, { respectReducedMotion: true } as any).subscriptions.length, 3)
  })
})

// ---------------------------------------------------------------------------
// The whole thing, as a Play
// ---------------------------------------------------------------------------

const EditorMessage = UiSchema.TaggedEnum({
  ClickedSave: {},
  ClickedStart: {},
  ClickedFinish: {},
  ClickedHide: {},
  ClickedTop: {},
  ClickedClean: {}
})

const Editor = Html.component({
  name: "Editor",
  model: Schema.Null,
  message: EditorMessage
}).make({
  init: () => null,
  update: {
    ClickedSave: ($) =>
      $.send(NotificationsProvider, showNotification({ id: "saved", type: "saved", title: "Saved", message: "Your note was saved" })),
    ClickedStart: ($) =>
      $.send(NotificationsProvider, showNotification({ id: "sync", title: "Syncing", message: "Wait", loading: true, autoClose: false })),
    ClickedFinish: ($) =>
      $.send(NotificationsProvider, updateNotification({ id: "sync", title: "Synced", loading: false, autoClose: 1000 })),
    ClickedHide: ($) => $.send(NotificationsProvider, hideNotification("sync")),
    ClickedTop: ($) =>
      $.send(NotificationsProvider, showNotification({ id: "top", message: "On top", position: "top-center", autoClose: false })),
    ClickedClean: ($) => $.send(NotificationsProvider, cleanNotifications())
  },
  view: (h) =>
    h.div(
      h.button.on("click", EditorMessage.ClickedSave()).children("Save"),
      h.button.on("click", EditorMessage.ClickedStart()).children("Start"),
      h.button.on("click", EditorMessage.ClickedFinish()).children("Finish"),
      h.button.on("click", EditorMessage.ClickedHide()).children("Hide"),
      h.button.on("click", EditorMessage.ClickedTop()).children("Top"),
      h.button.on("click", EditorMessage.ClickedClean()).children("Clean")
    )
})

const AppMessage = UiSchema.TaggedEnum({
  OpenedNotification: { id: Schema.String },
  ClosedNotification: { id: Schema.String }
})

const App = Html.component({
  name: "App",
  model: Schema.Struct({ opened: Schema.Array(Schema.String), closed: Schema.Array(Schema.String) }),
  message: AppMessage
}).make({
  init: () => ({ opened: [], closed: [] }),
  update: {
    OpenedNotification: ($, { id }) => $.evolve({ opened: (ids) => [...ids, id] }),
    ClosedNotification: ($, { id }) => $.evolve({ closed: (ids) => [...ids, id] })
  },
  view: (h, model) =>
    Notifications(h, {
      position: "top-right",
      types: { saved: { color: "teal", icon: h.span.class("check-icon").children("✓") } },
      onOpen: (notification) => AppMessage.OpenedNotification({ id: notification.id }),
      onClose: (notification) => AppMessage.ClosedNotification({ id: notification.id }),
      children: h.div(h.p(`opened: ${model.opened.join(",")}`), h.p(`closed: ${model.closed.join(",")}`), Editor(h, {}))
    })
})

const notificationById = (id: string) =>
  Locator.and(Locator.className("mantine-Notifications-notification"), Locator.attr("id", id))
const rootAt = (position: string) =>
  Locator.and(Locator.className("mantine-Notifications-root"), Locator.attr("data-position", position))

describe("Notifications behaviour", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("show draws Mantine's card in its root, enters, and the close button reports onClose", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        yield* play.expect(rootAt("top-right")).toExist()
        yield* play.click(Locator.text("Save"))
        yield* play.expect(Locator.text("opened: saved", { exact: true })).toExist()
        const card = notificationById("saved")
        // Mounted with the exited styles: hidden, collapsed, off to the right.
        yield* play.expect(card).toHaveStyle({
          "--notifications-state-opacity": "0",
          "--notifications-state-transform": "translateX(100%)",
          maxHeight: "0"
        })
        yield* TestAnimationFrames.fire()
        yield* TestAnimationFrames.fire()
        yield* play.expect(card).toHaveStyle({ "--notifications-state-opacity": "1", maxHeight: "200px" })
        yield* play.expect(Locator.inside(card, Locator.className("check-icon"))).toExist()
        yield* play.expect(card).toHaveStyle({ "--notification-color": "var(--mantine-color-teal-filled)" })
        yield* play.expect(Locator.inside(rootAt("top-right"), Locator.className("mantine-Notification-title")))
          .toHaveText("Saved")
        yield* play.click(Locator.inside(card, Locator.className("mantine-Notification-closeButton")))
        yield* play.expect(Locator.text("closed: saved", { exact: true })).toExist()
        // The exit keeps the element, with the out styles, until it ends.
        yield* play.expect(card).toHaveStyle({ "--notifications-state-opacity": "0", maxHeight: "0" })
        yield* TestClock.adjust("249 millis")
        yield* play.expect(card).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(card).toBeAbsent()
      }))

    it.effect("auto close after 4000ms; hovering pauses it and leaving restarts it in full", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        yield* play.click(Locator.text("Save"))
        const card = notificationById("saved")
        yield* TestClock.adjust("3000 millis")
        yield* play.fire(card, "pointerenter", { pointerType: "mouse" })
        yield* TestClock.adjust("5000 millis")
        yield* play.expect(Locator.text("closed:", { exact: true })).toExist()
        yield* play.fire(card, "pointerleave", { pointerType: "mouse" })
        yield* TestClock.adjust("3999 millis")
        yield* play.expect(Locator.text("closed:", { exact: true })).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.text("closed: saved", { exact: true })).toExist()
      }))

    it.effect("a loading notification is updated (its timer starts), then hidden by its own timer", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        yield* play.click(Locator.text("Start"))
        yield* play.expect(Locator.className("mantine-Notification-loader")).toExist()
        yield* TestClock.adjust("10000 millis")
        yield* play.expect(notificationById("sync")).toExist()
        yield* play.click(Locator.text("Finish"))
        yield* play.expect(Locator.className("mantine-Notification-title")).toHaveText("Synced")
        yield* play.expect(Locator.className("mantine-Notification-loader")).toBeAbsent()
        yield* TestClock.adjust("1000 millis")
        yield* play.expect(Locator.text("closed: sync", { exact: true })).toExist()
      }))

    it.effect("per-notification position, hide and clean", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        yield* play.click(Locator.text("Top"))
        yield* play.expect(Locator.inside(rootAt("top-center"), notificationById("top"))).toExist()
        yield* play.click(Locator.text("Start"))
        yield* play.click(Locator.text("Hide"))
        yield* play.expect(Locator.text("closed: sync", { exact: true })).toExist()
        yield* play.click(Locator.text("Clean"))
        yield* TestClock.adjust("250 millis")
        yield* play.expect(notificationById("top")).toBeAbsent()
        // `clean` reports no onClose.
        yield* play.expect(Locator.text("closed: sync", { exact: true })).toExist()
      }))
  })
})

// ---------------------------------------------------------------------------
// The mounts' DOM work, in the browser host (happy-dom)
// ---------------------------------------------------------------------------

const BrowserAppMessage = UiSchema.TaggedEnum({ ClosedNotification: { id: Schema.String } })

const BrowserApp = Html.component({
  name: "BrowserApp",
  props: Schema.Struct({ withinPortal: Schema.Boolean }),
  model: Schema.Struct({ closed: Schema.Array(Schema.String) }),
  message: BrowserAppMessage
}).make({
  init: () => ({ closed: [] }),
  update: { ClosedNotification: ($, { id }) => $.evolve({ closed: (ids) => [...ids, id] }) },
  view: (h, model) =>
    Notifications(h, {
      withinPortal: h.props.withinPortal,
      autoClose: false,
      transitionDuration: 10,
      initialNotifications: [{ id: "a", message: "Drag me" }, { id: "b", message: "Scroll me" }],
      onClose: (notification) => BrowserAppMessage.ClosedNotification({ id: notification.id }),
      children: h.p.id("closed").children(model.closed.join(","))
    })
})

const wait = (ms: number) => Effect.promise(() => new Promise((resolve) => setTimeout(resolve, ms)))
const pointer = (type: string, target: EventTarget, clientX: number) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX, clientY: 0 })
  )

describe("Notifications in the browser host", () => {
  it.live("drag: follows the pointer past 5px, a release dismisses it, then it hides", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main>`
      yield* BrowserHost.mountEffect(BrowserApp, { withinPortal: false }, document.getElementById("app")!)
      yield* wait(20)
      const card = document.getElementById("a")!
      pointer("pointerdown", card, 100)
      pointer("pointermove", document, 103)
      yield* wait(10)
      // Under the 5px threshold: nothing moves.
      assert.strictEqual(card.style.getPropertyValue("--notifications-swipe-offset"), "0px")
      pointer("pointermove", document, 130)
      yield* wait(10)
      assert.strictEqual(card.style.getPropertyValue("--notifications-swipe-offset"), "30px")
      assert.strictEqual(card.style.transitionDuration, "0ms, 0ms, 0ms")
      pointer("pointerup", document, 130)
      yield* wait(5)
      assert.strictEqual(card.style.getPropertyValue("--notifications-swipe-opacity"), "0")
      yield* wait(40)
      assert.strictEqual(document.getElementById("closed")!.textContent, "a")
    }).pipe(Effect.scoped))

  it.live("horizontal scroll over a hovered notification swipes it away", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main>`
      yield* BrowserHost.mountEffect(BrowserApp, { withinPortal: false }, document.getElementById("app")!)
      yield* wait(20)
      const card = document.getElementById("b")!
      card.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }))
      yield* wait(10)
      const wheel = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaX: -30, deltaY: 0 })
      card.dispatchEvent(wheel)
      assert.isTrue(wheel.defaultPrevented)
      yield* wait(40)
      assert.strictEqual(document.getElementById("closed")!.textContent, "b")
    }).pipe(Effect.scoped))

  it.live("withinPortal: a root is shown again, above a popup that opens later, not above its siblings", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main><div id="later" popover="manual">Later</div>`
      yield* BrowserHost.mountEffect(BrowserApp, { withinPortal: true }, document.getElementById("app")!)
      yield* wait(20)
      const roots = Array.from(document.querySelectorAll<HTMLElement>(".mantine-Notifications-root"))
      assert.strictEqual(roots.length, 6)
      const root = roots[3]!
      // happy-dom has no popover API: stand in for the browser's.
      const calls: Array<string> = []
      let open = true
      const matches = root.matches.bind(root)
      root.matches = ((selector: string) => (selector === ":popover-open" ? open : matches(selector))) as typeof root.matches
      root.hidePopover = () => {
        calls.push("hide")
        open = false
      }
      root.showPopover = () => {
        calls.push("show")
        open = true
      }
      const toggle = (target: Element) =>
        target.dispatchEvent(Object.assign(new Event("toggle"), { newState: "open" }))
      toggle(roots[0]!)
      yield* wait(5)
      assert.deepStrictEqual(calls, [])
      toggle(document.getElementById("later")!)
      yield* wait(5)
      assert.deepStrictEqual(calls, ["hide", "show"])
    }).pipe(Effect.scoped))
})

const StackedApp = Html.component({
  name: "StackedApp",
  model: Schema.Null,
  message: Schema.Never
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    Notifications(h, {
      layout: "stacked",
      autoClose: false,
      initialNotifications: [{ id: "a", message: "Older" }, { id: "b", message: "Newer" }]
    })
})

describe("Notifications stacked layout", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the ones behind are inert until the pointer is over the stack; it collapses 200ms after", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(StackedApp, {})
        const group = Locator.inside(
          rootAt("bottom-right"),
          Locator.and(Locator.tag("div"), Locator.not(Locator.attr("class")))
        )
        yield* play.expect(rootAt("bottom-right")).toHaveAttributes({ "data-layout": "stacked" })
        yield* play.expect(notificationById("a")).toHaveAttributes({ inert: "" })
        yield* play.expect(notificationById("b")).toHaveAttributes({ inert: false })
        yield* play.expect(notificationById("a")).toHaveStyle({ pointerEvents: "none", zIndex: "1" })
        yield* play.fire(group, "pointerenter", { pointerType: "mouse" })
        yield* play.expect(notificationById("a")).toHaveAttributes({ inert: false })
        yield* play.expect(notificationById("a")).toHaveStyle({
          transform: "translateY(-96px) translate3d(var(--notifications-swipe-offset), 0, 0)"
        })
        yield* play.fire(group, "pointerleave", { pointerType: "mouse" })
        yield* play.expect(notificationById("a")).toHaveAttributes({ inert: false })
        yield* TestClock.adjust("200 millis")
        yield* play.expect(notificationById("a")).toHaveAttributes({ inert: "" })
      }))
  })
})
