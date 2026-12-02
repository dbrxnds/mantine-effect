/**
 * Pill and PillGroup — Mantine `Pill` and `Pill.Group` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Pill`. Same DOM
 * (`span.root > span.label [button.remove]`), classes, data attributes and
 * CSS variables. The remove button sends `onRemove`, and cancels its
 * `mousedown` so a surrounding input keeps focus, as Mantine's. Pill
 * returns the label builder: `.children(...)` lands where Mantine puts
 * `children`. PillGroup returns its root.
 *
 *   PillGroup(h, { size: "sm" }).children(
 *     Pill(h, { group: { size: "sm" }, withRemoveButton: true, onRemove: Msg.RemovedTag({ tag }) }).children(tag)
 *   )
 *
 * Declared divergences: a Pill reads its group's `size` and `disabled`
 * from React context in Mantine; here pass them as `group`, and the
 * PillsInput context (filled variant → `contrast`) is `variant: "contrast"`
 * (composition, rule 2). Mantine's bug (rule 6): PillGroup's `gap` leaks onto
 * the DOM as a `gap` attribute; not copied.
 */
import type { Html } from "@effect/ui/html"
import { PillClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"

export type PillSelector = "root" | "label" | "remove"

export interface PillGroupContext {
  readonly size?: MantineSize | (string & {}) | undefined
  readonly disabled?: boolean | undefined
}

export interface PillOptions<Msg> extends BoxProps, StylesApiProps<PillSelector>, ThemeProps {
  readonly size?: MantineSize | (string & {}) | undefined
  readonly radius?: MantineRadius | undefined
  /** Defaults to `"default"`. */
  readonly variant?: "default" | "contrast" | (string & {}) | undefined
  readonly withRemoveButton?: boolean | undefined
  /** The message the remove button sends. */
  readonly onRemove?: NoInfer<Msg> | undefined
  readonly removeButtonProps?: Omit<CloseButtonOptions<Msg>, "onPress"> | undefined
  /**
   * Decorates the remove button, for a press that asks for more than one
   * message (`PillsInputRequests`' `remove` part); in place of `onRemove`.
   */
  readonly removePart?: (<B>(button: B) => B) | undefined
  readonly disabled?: boolean | undefined
  /** What Mantine's PillGroup context gives the pill. */
  readonly group?: PillGroupContext | undefined
}

export const Pill = <Msg>(h: Html.H<Msg>, options: PillOptions<Msg> = {}) => {
  const props = useProps("Pill", { variant: "default" } as Partial<PillOptions<Msg>>, options)
  const { theme, disabled, withRemoveButton, removeButtonProps } = props
  const size = props.size || props.group?.size || undefined
  const variant = props.variant || "default"
  const getStyles = createStyles<PillSelector, typeof props>({
    name: "Pill",
    classes: PillClasses,
    props,
    varsResolver: (_, { radius }) => ({
      root: {
        "--pill-fz": getSize(size, "pill-fz"),
        "--pill-height": getSize(size, "pill-height"),
        "--pill-radius": radius === undefined ? undefined : getRadius(radius)
      }
    })
  })
  const remove = getStyles("remove", { className: removeButtonProps?.className, style: removeButtonProps?.style })
  const label = styled(h.span, getStyles, "label")
  const removeButton = () => {
    const button = CloseButton(h, {
      variant: "transparent",
      radius: props.radius,
      unstyled: props.unstyled,
      theme,
      ...removeButtonProps,
      attrs: { tabindex: "-1", "aria-hidden": "true", ...removeButtonProps?.attrs, ...remove.attributes },
      className: remove.className,
      style: remove.style,
      onPress: props.onRemove
    }).on("mousedown", () => undefined, { preventDefault: "always" })
    return props.removePart === undefined ? button : props.removePart(button)
  }
  return label.forward((labelNode) =>
    applyBox(h.span, getStyles("root", { variant }), {
      variant,
      size,
      mod: [{ "with-remove": withRemoveButton && !disabled, disabled: disabled || props.group?.disabled }, props.mod],
      box: props,
      theme
    }).children(
      labelNode,
      withRemoveButton === true && removeButton()
    )
  )
}

export type PillGroupSelector = "group"

export interface PillGroupOptions extends BoxProps, StylesApiProps<PillGroupSelector>, ThemeProps {
  readonly size?: MantineSize | (string & {}) | undefined
  /** Space between pills: a theme size key, px or any CSS length. */
  readonly gap?: MantineSize | (string & {}) | number | undefined
  readonly disabled?: boolean | undefined
}

export const PillGroup = <Msg>(h: Html.H<Msg>, options: PillGroupOptions = {}) => {
  const props = useProps("PillGroup", null, options)
  const size = props.size || undefined
  const getStyles = createStyles<PillGroupSelector, typeof props>({
    name: "PillGroup",
    classes: PillClasses,
    props,
    rootSelector: "group",
    varsResolver: (_, { gap }) => ({
      group: { "--pg-gap": gap !== undefined ? getSize(gap) : getSize(size, "pg-gap") }
    })
  })
  return applyBox(h.div, getStyles("group"), { size, mod: props.mod, box: props, theme: props.theme })
}
