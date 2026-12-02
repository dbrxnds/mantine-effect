// @vitest-environment happy-dom
import { Drawer as MDrawer, Modal as MModal } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, focus, key, type Scenario, wait } from "./behavior.ts"
import { ModalStack } from "../src/components/ModalBase.ts"
import { popoverProjection, press, pressOutside } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

/**
 * Both sides own `opened` (the caller's, as Mantine's Modal is controlled
 * only): a button outside opens it, and `onClose` closes it.
 */
const dialog = (
  kind: "Modal" | "Drawer",
  props: Props,
  steps: Scenario["steps"],
  body: "buttons" | "input" | "autofocus" | "text" = "buttons",
  initial: Record<string, unknown> = { opened: false }
): Scenario => {
  const mantineBody = () =>
    body === "buttons"
      ? [m("button", { key: 1, className: "one" }, "One"), m("button", { key: 2, className: "two" }, "Two")]
      : body === "input"
      ? [m("input", { key: 1, "aria-label": "Name" })]
      : body === "autofocus"
      ? [m("button", { key: 1, className: "one" }, "One"), m("button", { key: 2, className: "two", "data-autofocus": true }, "Two")]
      : ["Text only"]
  const portBody = (h: any) =>
    body === "buttons"
      ? [h.button.class("one").children("One"), h.button.class("two").children("Two")]
      : body === "input"
      ? [h.input.attr("aria-label", "Name")]
      : body === "autofocus"
      ? [h.button.class("one").children("One"), h.button.class("two").attr("data-autofocus", "true").children("Two")]
      : ["Text only"]
  const Mantine = kind === "Modal" ? MModal : MDrawer
  return {
    initial,
    mantine: (s, set) =>
      m(
        "div",
        { className: "page" },
        m("button", { className: "open", onClick: () => set("opened")(true) }, "Open"),
        m(Mantine, { title: "Title", ...props, opened: s.opened, onClose: () => set("opened")(false) }, ...mantineBody())
      ),
    port: (M, h, s, set) =>
      h.div.class("page").children(
        h.button.class("open").on("click", set("opened")(true)).children("Open"),
        (kind === "Modal" ? M.Modal : M.Drawer)(h, {
          title: "Title",
          ...(props as any),
          opened: s.opened as boolean,
          onClose: set("opened")(false),
          children: portBody(h)
        })
      ),
    steps,
    project: modalProjection,
    keep: ARIA_STATES
  }
}

/**
 * The kit's dialog parts: its blocker layer and its focus guards are left
 * out, the content's `aria-modal`/ids are the kit's (ModalBase.ts' header),
 * and Mantine's `<section>` content is the kit's `<div role="dialog">`.
 */
const modalProjection: Scenario["project"] = {
  ...popoverProjection,
  // RemoveScroll's bare `<div>` around Mantine's root.
  unwrapMantine: (node) => node.tag === "div" && Object.keys(node.attrs).length === 0,
  drop: (node) =>
    node.attrs["data-base-ui-focus-guard"] !== undefined || node.attrs["data-focus-guard"] !== undefined ||
    (node.tag === "span" && node.attrs["aria-hidden"] !== undefined && node.attrs.tabindex !== undefined) ||
    (node.tag === "div" && node.attrs.class === undefined && node.attrs["data-dialog-blocker"] !== undefined),
  tags: (node) => (node.tag === "section" && node.attrs.role === "dialog" ? "div" : undefined),
  ignore: ["aria-modal", "aria-labelledby", "aria-describedby"]
}

const open = click(".open")

for (const kind of ["Modal", "Drawer"] as const) {
  describe(`${kind} behavior`, () => {
    it.live("the close button closes it, focus goes back", () =>
      behaviorParity(dialog(kind, {}, [open, wait(30), press(".mantine-" + kind + "-close"), wait(30)])))

    it.live("Escape closes it", () => behaviorParity(dialog(kind, {}, [open, wait(30), key("Escape"), wait(30)])))

    it.live("closeOnEscape: false", () =>
      behaviorParity(dialog(kind, { closeOnEscape: false }, [open, wait(30), key("Escape"), wait(30)])))

    it.live("a press on the overlay closes it", () =>
      behaviorParity(dialog(kind, {}, [open, wait(30), press(".mantine-" + kind + "-overlay"), wait(30)])))

    it.live("closeOnClickOutside: false", () =>
      behaviorParity(dialog(kind, { closeOnClickOutside: false }, [open, wait(30), press(".mantine-" + kind + "-overlay"), wait(30)])))

    it.live("a press inside the content keeps it open", () =>
      behaviorParity(dialog(kind, {}, [open, wait(30), press(".two"), press(".mantine-" + kind + "-body"), wait(30)])))

    it.live("trapFocus: the first tabbable takes focus, Tab cycles inside", () =>
      behaviorParity(dialog(kind, {}, [open, wait(30), key("Tab"), key("Tab"), key("Tab"), key("Tab", { shiftKey: true })])))

    it.live("data-autofocus takes the initial focus", () =>
      behaviorParity(dialog(kind, {}, [open, wait(30)], "autofocus")))

    it.live("an input takes the initial focus", () => behaviorParity(dialog(kind, { withCloseButton: false }, [open, wait(30)], "input")))

    it.live("nothing tabbable: the content takes focus", () =>
      behaviorParity(dialog(kind, { withCloseButton: false }, [open, wait(30), key("Escape"), wait(30)], "text")))

    it.live("trapFocus: false leaves focus where it was", () =>
      behaviorParity(dialog(kind, { trapFocus: false }, [open, wait(30), key("Tab"), key("Escape"), wait(30)])))

    it.live("trapFocus: false ignores data-autofocus", () =>
      behaviorParity(dialog(kind, { trapFocus: false }, [open, wait(30)], "autofocus")))

    it.live("returnFocus: false", () =>
      behaviorParity(dialog(kind, { returnFocus: false }, [open, wait(30), key("Escape"), wait(30)])))

    it.live("withCloseButton: false, no title", () =>
      behaviorParity(dialog(kind, { withCloseButton: false, title: undefined }, [open, wait(30), key("Escape"), wait(30)])))

    it.live("withOverlay: false", () =>
      behaviorParity(dialog(kind, { withOverlay: false }, [open, wait(30), pressOutside(), wait(30)])))

    it.live("keepMounted: hidden, not removed", () =>
      behaviorParity(dialog(kind, { keepMounted: true }, [open, wait(30), key("Escape"), wait(30)])))

    it.live("onEnterTransitionEnd and onExitTransitionEnd", () =>
      behaviorParity({
        ...dialog(kind, {}, [open, wait(30), key("Escape"), wait(30)]),
        mantine: (s, set) =>
          m(
            "div",
            { className: "page" },
            m("button", { className: "open", onClick: () => set("opened")(true) }, "Open"),
            m(kind === "Modal" ? MModal : MDrawer, {
              title: "Title",
              opened: s.opened,
              onClose: () => set("opened")(false),
              onEnterTransitionEnd: () => set("transition")("entered"),
              onExitTransitionEnd: () => set("transition")("exited")
            }, m("button", { className: "one" }, "One"), m("button", { className: "two" }, "Two"))
          ),
        port: (M, h, s, set) =>
          h.div.class("page").children(
            h.button.class("open").on("click", set("opened")(true)).children("Open"),
            (kind === "Modal" ? M.Modal : M.Drawer)(h, {
              title: "Title",
              opened: s.opened as boolean,
              onClose: set("opened")(false),
              onEnterTransitionEnd: set("transition")("entered"),
              onExitTransitionEnd: set("transition")("exited"),
              children: [h.button.class("one").children("One"), h.button.class("two").children("Two")]
            })
          )
      }))

    it.live("Escape from a focused field closes it", () =>
      behaviorParity(dialog(kind, { withCloseButton: false }, [open, wait(30), focus("input"), key("Escape"), wait(30)], "input")))
  })
}

describe("Modal.Stack behavior", () => {
  const stack = (steps: Scenario["steps"]): Scenario => ({
    initial: { first: false, second: false },
    mantine: (s, set) =>
      m(
        "div",
        { className: "page" },
        m("button", { className: "open", onClick: () => set("first")(true) }, "Open"),
        m(
          MModal.Stack,
          null,
          m(MModal, { stackId: "first", title: "First", opened: s.first, onClose: () => set("first")(false) },
            m("button", { className: "next", onClick: () => set("second")(true) }, "Next")),
          m(MModal, { stackId: "second", title: "Second", opened: s.second, onClose: () => set("second")(false) },
            m("button", { className: "done" }, "Done"))
        )
      ),
    port: (M, h, s, set) =>
      h.div.class("page").children(
        h.button.class("open").on("click", set("first")(true)).children("Open"),
        ModalStack(h, {
          children: [
            M.Modal(h, {
              key: "first",
              stackId: "first",
              title: "First",
              opened: s.first as boolean,
              onClose: set("first")(false),
              children: h.button.class("next").on("click", set("second")(true)).children("Next")
            }),
            M.Modal(h, {
              key: "second",
              stackId: "second",
              title: "Second",
              opened: s.second as boolean,
              onClose: set("second")(false),
              children: h.button.class("done").children("Done")
            })
          ]
        })
      ),
    steps,
    // ModalStack's own `display: contents` wrapper (ModalBase.ts' header: a stack is a component).
    project: { ...modalProjection, unwrap: (node) => modalProjection!.unwrap!(node) || node.attrs.style === "display: contents" },
    keep: ARIA_STATES
  })

  it.live("the second opens over the first; Escape closes the top one, then the next", () =>
    behaviorParity(stack([open, wait(30), press(".next"), wait(30), key("Escape"), wait(30), key("Escape"), wait(30)])))

  it.live("the close button of the top one", () =>
    behaviorParity(stack([open, wait(30), press(".next"), wait(30), press(".mantine-Modal-close", 1), wait(30)])))
})
