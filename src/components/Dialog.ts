/**
 * Dialog — Mantine `Dialog` on Effect UI: a card fixed at a corner of the
 * viewport (a cookie notice, a "subscribe" prompt…), shown and hidden with a
 * transition.
 *
 * Upstream: `@mantine/core/components/Dialog` (`Affix` > `Transition` >
 * `Paper` > `[CloseButton] children`). Same DOM, classes, data attributes
 * and CSS variables (`--dialog-size`, `--affix-*`, `--paper-*`), so
 * Mantine's CSS styles it unchanged.
 *
 * The caller owns `opened` and hears the close button as `onClose`. The
 * enter and exit animations run through the headless `Transition`
 * (`transitionProps`, `pop-top-right` for 200ms by default): closing keeps
 * the card until its exit transition ends, and `keepMounted` keeps it in
 * the page with `display: none` once exited. Mantine's transition callbacks
 * are messages in `transitionProps` (`onEnter`, `onEntered`, `onExit`,
 * `onExited`).
 *
 *   Dialog(h, {
 *     opened: model.subscribeOpen,
 *     withCloseButton: true,
 *     onClose: Msg.ClickedCloseSubscribe(),
 *     size: "lg",
 *     radius: "md",
 *     children: [Text(h, { size: "sm", mb: "xs", fw: 500 }).children("Subscribe to email newsletter"), form]
 *   })
 *
 * The children are an option: the card is drawn by the `Transition` child
 * component, so there's no builder to return. Two Dialogs under one parent
 * need a `key`. Root classes, style and attributes go through the options
 * (`className`, `style`, `attributes.root`, style props), and land on the
 * card (the Paper), as Mantine's.
 *
 * Portals: Mantine renders the Affix through `OptionalPortal` (nothing on
 * the server, then a node at the end of `document.body`). As the `Affix`
 * port, the Dialog renders where it's called, as Mantine's
 * `withinPortal={false}`; `position: fixed` places it against the viewport
 * either way. It isn't an anchored popup, so it doesn't go to the top layer.
 *
 * Declared divergences: none. (`keepMountedMode: "activity"`, Mantine's
 * default for a kept transition, hides with `display: none`: that's
 * `Transition`'s, see Transition.ts.)
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { DialogClasses } from "../core/classes.ts"
import {
  type BoxProps,
  createStyles,
  pickStyleProps,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import type { MantineTransition } from "../core/transitionStyles.ts"
import { getSize, isNumberLike, type MantineRadius, type MantineShadow, type MantineSize } from "../core/units.ts"
import { Affix, type AffixPosition } from "./Affix.ts"
import { CloseButton } from "./CloseButton.ts"
import { Paper } from "./Paper.ts"
import { Transition } from "./Transition.ts"

export type DialogSelector = "root" | "closeButton"

/** Mantine's `transitionProps` (`TransitionOverride`), with the callbacks as messages. */
export interface DialogTransitionProps<Msg> {
  /** A named Mantine transition or custom styles. `fade` when `transitionProps` is given without one. */
  readonly transition?: MantineTransition | (string & {}) | undefined
  /** Milliseconds. */
  readonly duration?: number | undefined
  /** Milliseconds, `duration` by default. */
  readonly exitDuration?: number | undefined
  /** `ease` by default. */
  readonly timingFunction?: string | undefined
  readonly enterDelay?: number | undefined
  readonly exitDelay?: number | undefined
  /** Overrides the Dialog's `keepMounted`. */
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  /** Sent when the enter transition starts (Mantine's `onEnter`). */
  readonly onEnter?: NoInfer<Msg> | undefined
  /** Sent when the enter transition ends (Mantine's `onEntered`). */
  readonly onEntered?: NoInfer<Msg> | undefined
  /** Sent when the exit transition starts (Mantine's `onExit`). */
  readonly onExit?: NoInfer<Msg> | undefined
  /** Sent when the exit transition ends (Mantine's `onExited`). */
  readonly onExited?: NoInfer<Msg> | undefined
}

export interface DialogOptions<Msg> extends BoxProps, StylesApiProps<DialogSelector>, ThemeProps {
  /** Whether the dialog shows. The caller owns it. */
  readonly opened: boolean
  /** Sent when the close button is pressed. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** Shows the close button. Default `false`. */
  readonly withCloseButton?: boolean | undefined
  /** Keeps the card in the page, hidden with `display: none`, while closed. Default `false`. */
  readonly keepMounted?: boolean | undefined
  /** Width: `xs`…`xl` (`--dialog-size-*`), a number of px or any CSS length. Default `md`. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Default `{ transition: "pop-top-right", duration: 200 }`; an object given replaces it whole, as in Mantine. */
  readonly transitionProps?: DialogTransitionProps<Msg> | undefined
  /** Where the Affix is fixed. Default `{ bottom: 30, right: 30 }`. */
  readonly position?: AffixPosition | undefined
  /** `z-index` of the Affix. Default `getDefaultZIndex("modal")` (200). */
  readonly zIndex?: string | number | undefined
  /** Paper's shadow. Default `md`. */
  readonly shadow?: MantineShadow | undefined
  readonly radius?: MantineRadius | undefined
  /** Paper's border. Default `true`. */
  readonly withBorder?: boolean | undefined
  readonly variant?: string | undefined
  readonly children?: View.Input<Msg> | undefined
  /** Names this child among its parent's `Dialog`s. */
  readonly key?: string | undefined
}

const defaultProps: Partial<DialogOptions<unknown>> = {
  shadow: "md",
  withBorder: true,
  transitionProps: { transition: "pop-top-right", duration: 200 },
  position: { bottom: 30, right: 30 }
}

export const dialogVars = (_theme: MantineTheme, { size }: DialogOptions<unknown>) => ({
  root: { "--dialog-size": getSize(size, "dialog-size") }
})

export const Dialog = <Msg>(h: Html.H<Msg>, options: DialogOptions<Msg>) => {
  const props = useProps("Dialog", defaultProps as Partial<DialogOptions<Msg>>, options)
  const { theme, unstyled } = props
  const getStyles = createStyles<DialogSelector, typeof props>({
    name: "Dialog",
    classes: DialogClasses,
    props,
    varsResolver: dialogVars
  })
  const transitionProps = props.transitionProps ?? {}
  const closeButton = getStyles("closeButton")
  const size = props.size

  return Transition(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      mounted: props.opened,
      ...(transitionProps.transition === undefined ? {} : { transition: transitionProps.transition as any }),
      ...(transitionProps.duration === undefined ? {} : { duration: transitionProps.duration }),
      ...(transitionProps.exitDuration === undefined ? {} : { exitDuration: transitionProps.exitDuration }),
      ...(transitionProps.timingFunction === undefined ? {} : { timingFunction: transitionProps.timingFunction }),
      ...(transitionProps.enterDelay === undefined ? {} : { enterDelay: transitionProps.enterDelay }),
      ...(transitionProps.exitDelay === undefined ? {} : { exitDelay: transitionProps.exitDelay }),
      keepMounted: transitionProps.keepMounted ?? props.keepMounted === true,
      ...(transitionProps.keepMountedMode === undefined ? {} : { keepMountedMode: transitionProps.keepMountedMode }),
      respectReducedMotion: theme.respectReducedMotion === true
    },
    onEmit: {
      StartedEnter: () => transitionProps.onEnter,
      Entered: () => transitionProps.onEntered,
      StartedExit: () => transitionProps.onExit,
      Exited: () => transitionProps.onExited
    },
    view: (transition) => {
      const root = getStyles("root", { style: transition.styles })
      return Affix(h, {
        theme,
        unstyled,
        ...(props.zIndex === undefined ? {} : { zIndex: props.zIndex }),
        ...(props.position === undefined ? {} : { position: props.position })
      }).children(
        transition.shouldRender
          ? Paper(h, {
            ...pickStyleProps(props),
            theme,
            unstyled,
            className: root.className,
            style: root.style as Html.Style,
            attributes: { root: root.attributes },
            shadow: props.shadow,
            radius: props.radius,
            withBorder: props.withBorder,
            variant: props.variant,
            hiddenFrom: props.hiddenFrom,
            visibleFrom: props.visibleFrom,
            lightHidden: props.lightHidden,
            darkHidden: props.darkHidden,
            // Mantine hands `size` on to Paper's Box, which writes it as `data-size`.
            mod: [{ "data-size": isNumberLike(size) ? undefined : (size as string | undefined) }, props.mod]
          }).children(
            props.withCloseButton === true &&
              CloseButton(h, {
                theme,
                unstyled,
                className: closeButton.className,
                style: closeButton.style as Html.Style,
                attributes: { root: closeButton.attributes },
                onPress: props.onClose
              }),
            props.children
          )
          : h.text("")
      )
    }
  }) as View.Child<Msg>
}
