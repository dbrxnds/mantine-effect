/**
 * ActionBar, ActionBarDivider and ActionBarCloseButton — Mantine
 * `ActionBar`, `ActionBar.Divider` and `ActionBar.CloseButton` on Effect UI:
 * a bar of bulk actions fixed at the bottom of the viewport, shown and
 * hidden with a transition.
 *
 * Upstream: `@mantine/core/components/ActionBar` (`Affix` > `Transition` >
 * `Paper[role=group]` > children). Same DOM, classes, data attributes, ARIA
 * and CSS variables (`--affix-*`, `--paper-*`), so Mantine's CSS styles it
 * unchanged.
 *
 * The caller owns `opened`; the close button and, with `closeOnEscape`,
 * Escape on the document request a close with `onClose`. The enter and exit
 * animations run through the headless `Transition` (`transitionProps`, `pop`
 * for 200ms by default): closing keeps the bar until its exit transition
 * ends, and `keepMounted` keeps it in the page with `display: none` once
 * exited. Mantine's transition callbacks are messages in `transitionProps`
 * (`onEnter`, `onEntered`, `onExit`, `onExited`).
 *
 *   ActionBar(h, {
 *     opened: model.selected.length > 0,
 *     closeOnEscape: true,
 *     onClose: Msg.RequestedClearSelection(),
 *     children: (actionBar) => [
 *       Text(h).children(`${model.selected.length} selected`),
 *       ActionBarDivider(h, { actionBar }),
 *       Button(h, { onPress: Msg.ClickedDelete() }).children("Delete"),
 *       ActionBarCloseButton(h, { actionBar, "aria-label": "Clear selection" })
 *     ]
 *   })
 *
 * The bar is drawn by a child component (the transition and the Escape
 * listener), so there's no builder to return. Two ActionBars under one
 * parent need a `key`. Root classes, style and attributes go through the
 * options (`className`, `style`, `attributes.root`, style props) and land on
 * the bar (the Paper), as Mantine's.
 *
 * Portals: Mantine renders the Affix through `OptionalPortal` (nothing on
 * the server, then a node at the end of `document.body`). As the `Affix`
 * port, the bar renders where it's called, as Mantine's
 * `withinPortal={false}`; `position: fixed` places it against the viewport
 * either way, so `withinPortal` and `portalProps` aren't options.
 *
 * Declared divergences:
 * - Composition (rule 2): Mantine's divider and close button read the bar
 *   from React context; here they take the `actionBar` the `children`
 *   closure hands out.
 * - No portals (rule 3): the bar, an `Affix`, renders where it's written
 *   (see above); `position: fixed` places it the same way.
 * - React's `<Activity>` (rule 4): `keepMountedMode: "activity"`, Mantine's
 *   default for a kept transition, hides with `display: none`.
 */
import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { ActionBarClasses } from "../core/classes.ts"
import {
  type BoxProps,
  createStyles,
  type GetStyles,
  pickStyleProps,
  type StylesApiProps,
  type ThemeProps,
  useProps,
  applyBox
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import type { MantineTransition } from "../core/transitionStyles.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { Affix, type AffixPosition } from "./Affix.ts"
import { mergeStylesApi } from "./Box.ts"
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"
import { Paper } from "./Paper.ts"
import { Transition, TransitionProps } from "./Transition.ts"

export type ActionBarSelector = "root" | "divider" | "closeButton"

/** Mantine's `transitionProps`, with its callbacks as messages. */
export interface ActionBarTransitionProps<Msg> {
  readonly transition?: MantineTransition | undefined
  readonly duration?: number | undefined
  readonly exitDuration?: number | undefined
  readonly timingFunction?: string | undefined
  readonly enterDelay?: number | undefined
  readonly exitDelay?: number | undefined
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  readonly onEnter?: Msg | undefined
  readonly onEntered?: Msg | undefined
  readonly onExit?: Msg | undefined
  readonly onExited?: Msg | undefined
}

export interface ActionBarOptions<Msg> extends BoxProps, StylesApiProps<ActionBarSelector>, ThemeProps {
  /** Names this child among its parent's ActionBars. */
  readonly key?: string | undefined
  /** Whether the bar shows. The caller owns it. */
  readonly opened: boolean
  /** The message the close button and Escape (with `closeOnEscape`) send. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** Escape on the document requests a close. Defaults to `false`. */
  readonly closeOnEscape?: boolean | undefined
  /** Keeps the bar in the page with `display: none` while closed. */
  readonly keepMounted?: boolean | undefined
  /** Defaults to `{ transition: "pop", duration: 200 }`. */
  readonly transitionProps?: ActionBarTransitionProps<NoInfer<Msg>> | undefined
  /** Where the bar is fixed. Defaults to `{ bottom: 30, left: 0, right: 0 }`. */
  readonly position?: AffixPosition | undefined
  /** Defaults to `getDefaultZIndex("modal")` (200). */
  readonly zIndex?: string | number | undefined
  /** Defaults to `true`. */
  readonly withBorder?: boolean | undefined
  /** Defaults to `"Actions"`. */
  readonly "aria-label"?: string | undefined
  readonly id?: string | undefined
  /** The bar's content, drawn with the parts given the `actionBar`. */
  readonly children?: ((actionBar: ActionBarContext<Msg>) => View.Input<Msg>) | undefined
}

/** What Mantine's ActionBar context holds: what the parts take as `actionBar`. */
export interface ActionBarContext<Msg> {
  readonly onClose: Msg | undefined
  readonly unstyled: boolean | undefined
  /** The bar's resolved props, for the parts' Styles API. */
  readonly props: ActionBarOptions<Msg> & { readonly theme: MantineTheme }
}

const defaultProps: Partial<ActionBarOptions<unknown>> = {
  withBorder: true,
  position: { bottom: 30, left: 0, right: 0 },
  transitionProps: { transition: "pop", duration: 200 },
  closeOnEscape: false,
  "aria-label": "Actions",
  zIndex: getDefaultZIndex("modal")
}

const ActionBarTransitionProps = Schema.Struct({
  ...TransitionProps.fields,
  closeOnEscape: Schema.Boolean
})

const ActionBarTransitionMessage = UiSchema.TaggedEnum({
  PressedEscape: {},
  StartedEnterTransition: {},
  EnteredTransition: {},
  StartedExitTransition: {},
  ExitedTransition: {}
})

export const ActionBarTransitionEvents = UiSchema.TaggedEnum({
  RequestedClose: {},
  StartedEnter: {},
  Entered: {},
  StartedExit: {},
  Exited: {}
})

/**
 * The bar's interaction state: its `Transition`, and the document's Escape
 * while it's open and `closeOnEscape` (Mantine's window `keydown` listener).
 */
export const ActionBarTransition = Html.component({
  name: "ActionBarTransition",
  props: ActionBarTransitionProps,
  model: Schema.Null,
  message: ActionBarTransitionMessage,
  events: ActionBarTransitionEvents,
  restore: false
}).make({
  init: () => null,
  update: ($, message) =>
    ActionBarTransitionMessage.match(message, {
      PressedEscape: () => $.emit(ActionBarTransitionEvents.RequestedClose()),
      StartedEnterTransition: () => $.emit(ActionBarTransitionEvents.StartedEnter()),
      EnteredTransition: () => $.emit(ActionBarTransitionEvents.Entered()),
      StartedExitTransition: () => $.emit(ActionBarTransitionEvents.StartedExit()),
      ExitedTransition: () => $.emit(ActionBarTransitionEvents.Exited())
    }),
  subscriptions: ({ props }) => [
    props.closeOnEscape && props.mounted &&
    HtmlSubscription.onDocument(
      "keydown",
      ({ composing, key }) => key === "Escape" && !composing ? ActionBarTransitionMessage.PressedEscape() : undefined
    )
  ],
  parts: (p) => {
    const { closeOnEscape: _, ...transition } = p.props
    return p.child(Transition, {
      props: transition,
      onEmit: {
        StartedEnter: () => ActionBarTransitionMessage.StartedEnterTransition(),
        Entered: () => ActionBarTransitionMessage.EnteredTransition(),
        StartedExit: () => ActionBarTransitionMessage.StartedExitTransition(),
        Exited: () => ActionBarTransitionMessage.ExitedTransition()
      },
      parts: (parts) => parts
    })
  }
})

/** A part's own Styles API over the bar's, as `ctx.getStyles(selector, { classNames, styles })`. */
const partStyles = (
  actionBar: ActionBarContext<any>,
  part: StylesApiProps<ActionBarSelector>
): GetStyles<ActionBarSelector> =>
  createStyles<ActionBarSelector, any>({
    name: "ActionBar",
    classes: ActionBarClasses,
    props: { ...actionBar.props, ...mergeStylesApi(actionBar.props, part), className: undefined, style: undefined }
  })

export const ActionBar = <Msg>(h: Html.H<Msg>, options: ActionBarOptions<Msg>) => {
  const props = useProps("ActionBar", defaultProps as Partial<ActionBarOptions<Msg>>, options)
  const { theme, unstyled } = props
  const getStyles = createStyles<ActionBarSelector, typeof props>({
    name: "ActionBar",
    classes: ActionBarClasses,
    props
  })
  const transitionProps = props.transitionProps ?? {}
  const actionBar: ActionBarContext<Msg> = { onClose: props.onClose, unstyled, props }
  // Transition's inferred requirements are `unknown` (reported); it needs none.
  return ActionBarTransition(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      mounted: props.opened,
      closeOnEscape: props.closeOnEscape === true,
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
      RequestedClose: () => props.onClose,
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
        // react-remove-scroll's `RemoveScroll.classNames.fullWidth`.
        className: "width-before-scroll-bar",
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
            withBorder: props.withBorder,
            hiddenFrom: props.hiddenFrom,
            visibleFrom: props.visibleFrom,
            lightHidden: props.lightHidden,
            darkHidden: props.darkHidden,
            mod: props.mod
          })
            .attrs({ role: "group", "aria-label": props["aria-label"], id: props.id })
            .children(props.children?.(actionBar))
          : h.text("")
      )
    }
  }) as unknown as View.Child<Msg, never>
}

export interface ActionBarDividerOptions<Msg> extends BoxProps, StylesApiProps<"divider"> {
  readonly actionBar: ActionBarContext<Msg>
  /** Defaults to `"separator"`. */
  readonly role?: string | undefined
  /** Defaults to `"vertical"`. */
  readonly "aria-orientation"?: "horizontal" | "vertical" | undefined
}

/** `ActionBar.Divider`: a vertical separator between groups of actions. */
export const ActionBarDivider = <Msg>(h: Html.H<Msg>, options: ActionBarDividerOptions<Msg>) => {
  const { actionBar } = options
  return applyBox(
    h.div,
    partStyles(actionBar, options)("divider", { className: options.className, style: options.style }),
    {
      mod: options.mod,
      box: options,
      theme: actionBar.props.theme,
      attrs: {
        role: options.role ?? "separator",
        "aria-orientation": options["aria-orientation"] ?? "vertical"
      }
    }
  )
}

export interface ActionBarCloseButtonOptions<Msg>
  extends
    Omit<CloseButtonOptions<Msg>, "onPress" | "classNames" | "styles">,
    Pick<StylesApiProps<"closeButton">, "classNames" | "styles">
{
  readonly actionBar: ActionBarContext<Msg>
}

/** `ActionBar.CloseButton`: a CloseButton that sends the bar's `onClose`. */
export const ActionBarCloseButton = <Msg>(h: Html.H<Msg>, options: ActionBarCloseButtonOptions<Msg>) => {
  const { actionBar, classNames, styles, className, style, unstyled, ...closeButton } = options
  const resolved = partStyles(actionBar, { classNames, styles })("closeButton", { className, style })
  return CloseButton(h, {
    theme: actionBar.props.theme,
    ...closeButton,
    className: resolved.className,
    style: resolved.style as Html.Style,
    attrs: { ...closeButton.attrs, ...resolved.attributes },
    unstyled: unstyled ?? actionBar.unstyled,
    onPress: actionBar.onClose
  })
}
