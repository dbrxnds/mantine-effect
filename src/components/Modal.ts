/**
 * Modal — Mantine `Modal` and its compound parts (`ModalRoot`,
 * `ModalOverlay`, `ModalContent`, `ModalHeader`, `ModalTitle`,
 * `ModalCloseButton`, `ModalBody`) on Effect UI, built on the
 * `@effect/ui-kit` headless `Dialog` through `ModalBase`.
 *
 * Upstream: `@mantine/core/components/Modal`. Same DOM
 * (`root > overlay + inner > content > header(title, close) + body`),
 * classes, data attributes and CSS variables (`--modal-size`,
 * `--modal-radius`, `--modal-y-offset`, `--modal-x-offset`, `--mb-*`), so
 * Mantine's CSS styles it unchanged.
 *
 * The caller owns `opened` and hears every close request as `onClose`
 * (close button, Escape unless `closeOnEscape: false`, a press outside
 * unless `closeOnClickOutside: false`):
 *
 *   Modal(h, { opened: model.settings, onClose: Msg.RequestedCloseSettings(), title: "Settings", children: "Body" })
 *
 * `children` lands in `mantine-Modal-body`. The kit's `Dialog` is a child
 * component, not a builder, so the body is an option rather than the
 * returned builder. The compound form takes a `children` function that
 * receives the context the parts need, in place of React context:
 *
 *   ModalRoot(h, { opened, onClose, children: (modal) => [
 *     ModalOverlay(modal),
 *     ModalContent(modal).children(
 *       ModalHeader(modal).children(ModalTitle(modal).children("Title"), ModalCloseButton(modal)),
 *       ModalBody(modal).children("Body")
 *     )
 *   ] })
 *
 * `ModalStack(h, { children: [Modal(h, { stackId: "first", … }), …] })` is
 * Mantine's `Modal.Stack`.
 *
 * Declared divergences: see `ModalBase.ts` (composition of the parts and
 * stacks, top layer instead of a portal, `<div role="dialog">` content, kit
 * ARIA/ids). `Modal`/`ModalRoot` return the kit's component node, not a
 * builder (the body is the `children` option).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ModalClasses } from "../core/classes.ts"
import {
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import type { CloseButtonOptions } from "./CloseButton.ts"
import type { TransitionOverride } from "./Popover.ts"
import {
  isPresent,
  modalBase,
  modalBaseBody,
  modalBaseCloseButton,
  modalBaseContent,
  type ModalBaseContext,
  modalBaseHeader,
  type ModalBaseOptions,
  modalBaseOverlay,
  type ModalBaseSelector,
  modalBaseTitle,
  type ModalOverlayOptions,
  type ModalPartOptions,
  modalScrollArea,
  ModalStack
} from "./ModalBase.ts"

export type ModalSelector = ModalBaseSelector

export type { ModalOverlayOptions, ModalPartOptions }
export { ModalStack }

/** The context `ModalRoot` hands its `children` function, for the compound parts. */
export type ModalContext<Msg> = ModalBaseContext<Msg>

export interface ModalRootOptions<Msg> extends ModalBaseOptions<Msg>, StylesApiProps<ModalSelector> {
  /** `md` by default: `xs`…`xl`, a number of px or any CSS width. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** `5dvh` by default. */
  readonly yOffset?: string | number | undefined
  readonly xOffset?: string | number | undefined
  readonly centered?: boolean | undefined
  readonly fullScreen?: boolean | undefined
  /** The compound parts, given the modal's context. */
  readonly children?: ((modal: ModalContext<Msg>) => View.Input<Msg>) | undefined
}

export interface ModalOptions<Msg> extends Omit<ModalRootOptions<Msg>, "children"> {
  readonly title?: View.Input<Msg> | undefined
  /** `true` by default. */
  readonly withOverlay?: boolean | undefined
  readonly overlayProps?: (ModalPartOptions & ModalOverlayOptions & { readonly transitionProps?: TransitionOverride<NoInfer<Msg>> | undefined }) | undefined
  /** `true` by default. */
  readonly withCloseButton?: boolean | undefined
  readonly closeButtonProps?: Omit<CloseButtonOptions<Msg>, "onPress"> | undefined
  /** The body's content. */
  readonly children?: View.Input<Msg> | undefined
}

const defaultProps: Partial<ModalRootOptions<unknown>> = {
  closeOnClickOutside: true,
  lockScroll: true,
  trapFocus: true,
  returnFocus: true,
  closeOnEscape: true,
  keepMounted: false,
  zIndex: 200,
  transitionProps: { duration: 200, transition: "fade-down" },
  yOffset: "5dvh"
}

export const modalVars = (_: MantineTheme, { radius, size, yOffset, xOffset }: ModalRootOptions<unknown>) => ({
  root: {
    "--modal-radius": radius === undefined ? undefined : getRadius(radius),
    "--modal-size": getSize(size, "modal-size"),
    "--modal-y-offset": rem(yOffset),
    "--modal-x-offset": rem(xOffset)
  }
})

/** Mantine's `ModalRoot`: the dialog, its root element and the context for the parts. */
export const ModalRoot = <Msg>(h: Html.H<Msg>, options: ModalRootOptions<Msg>) => {
  const props = useProps("ModalRoot", defaultProps as Partial<ModalRootOptions<Msg>>, options)
  const getStyles = createStyles<ModalSelector, typeof props & ThemeProps & BoxProps>({
    name: "Modal",
    classes: ModalClasses,
    props,
    varsResolver: modalVars as any
  })
  return modalBase(h, {
    name: "Modal",
    props,
    root: getStyles("root"),
    rootMod: { "full-screen": props.fullScreen, centered: props.centered },
    size: props.size,
    contentMod: { "full-screen": props.fullScreen, "modal-content": true },
    contentRadius: props.radius,
    scrollStyle: { maxHeight: props.fullScreen ? "100dvh" : `calc(100dvh - (${rem(props.yOffset)} * 2))` },
    transition: "pop",
    getStyles: (selector, opts = {}) =>
      selector === "root" ? getStyles(selector) : getStyles(selector, { className: opts.className, style: opts.style }),
    children: (ctx) => props.children?.(ctx) ?? null
  })
}

/** Mantine's `ModalOverlay`. Returns `undefined` in a nested modal (kit). */
export const ModalOverlay = <Msg>(modal: ModalContext<Msg>, options: ModalPartOptions & ModalOverlayOptions = {}) =>
  modalBaseOverlay(modal, options)

/** Mantine's `ModalContent`: the inner wrapper and the dialog. `.children(...)` lands in the content. */
export const ModalContent = <Msg>(
  modal: ModalContext<Msg>,
  options: ModalPartOptions & { readonly radius?: MantineRadius | undefined } = {}
) => modalBaseContent(modal, { ...options, innerProps: { className: options.className, style: options.style } })

/** Mantine's `ModalHeader`. */
export const ModalHeader = <Msg>(modal: ModalContext<Msg>, options: ModalPartOptions = {}) =>
  modalBaseHeader(modal, options)

/** Mantine's `ModalTitle`: labels the dialog. */
export const ModalTitle = <Msg>(modal: ModalContext<Msg>, options: ModalPartOptions = {}) =>
  modalBaseTitle(modal, options)

/** Mantine's `ModalCloseButton`: a press asks to close (`onClose`). */
export const ModalCloseButton = <Msg>(
  modal: ModalContext<Msg>,
  options: Omit<CloseButtonOptions<Msg>, "onPress"> = {}
) => modalBaseCloseButton(modal, options)

/** Mantine's `ModalBody`: describes the dialog. */
export const ModalBody = <Msg>(modal: ModalContext<Msg>, options: ModalPartOptions = {}) =>
  modalBaseBody(modal, options)

/**
 * Mantine's `Modal`: `ModalRoot` with an overlay, a header (title and close
 * button) and a body holding `children`.
 */
export const Modal = <Msg>(h: Html.H<Msg>, options: ModalOptions<Msg>) => {
  const withOverlay = options.withOverlay !== false
  const withCloseButton = options.withCloseButton !== false
  const hasHeader = isPresent(options.title) || withCloseButton
  const { title, overlayProps, closeButtonProps, children, ...rootOptions } = options
  const { transitionProps: overlayTransitionProps, ...overlayOptions } = overlayProps ?? {}
  return ModalRoot(h, {
    ...rootOptions,
    ...(overlayTransitionProps === undefined ? {} : { overlayTransitionProps }),
    ...(withOverlay ? {} : { overlayVisible: false }),
    children: (modal) => [
      withOverlay && ModalOverlay(modal, overlayOptions),
      ModalContent(modal, { radius: options.radius }).children(
        modalScrollArea(modal, [
          hasHeader &&
          ModalHeader(modal).children(
            isPresent(title) && ModalTitle(modal).children(title),
            withCloseButton && ModalCloseButton(modal, closeButtonProps)
          ),
          ModalBody(modal).children(children)
        ])
      )
    ]
  })
}
