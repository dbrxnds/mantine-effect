/**
 * Avatar and AvatarGroup — Mantine `Avatar` and `Avatar.Group` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Avatar`. Same DOM (`root > img` or
 * `root > span.placeholder > (children | initials | icon)`), classes, data
 * attributes and CSS variables. Avatar returns the placeholder builder:
 * `.children(...)` lands in it (replacing the initials or icon), as Mantine's
 * `children` do; with a `src` the image shows instead. AvatarGroup returns
 * its root (`.children(avatars)`).
 *
 *   AvatarGroup(h, { spacing: "sm" }).children(
 *     Avatar(h, { src: "a.png", withinGroup: true }),
 *     Avatar(h, { name: "Jane Doe", color: "initials", withinGroup: true })
 *   )
 *
 * With a `src`, Mantine keeps whether the image failed in React state and
 * falls back to the placeholder. Here that interaction state lives in the
 * headless `AvatarImage` component, mounted when the avatar has a `key`
 * (Effect UI identifies a stateful child by key, and an avatar is a
 * frequently repeated view function that can't invent one): the image's
 * `error` sets it, and a new `src` clears it (Mantine's
 * `useEffect(() => setError(!src), [src])`). Without a `key` the avatar
 * renders the image, Mantine's settled state, and `onImageError` tells the
 * caller, which can drop `src` to show the placeholder.
 *
 * Polymorphic: `component` takes a tag name or a builder, `renderRoot` maps
 * the styled root.
 *
 * Declared divergences:
 * - Composition (rule 2): React context tells an Avatar it's in a group;
 *   here pass `withinGroup: true`.
 * - Identity is explicit (rule 5): the automatic fallback on an image
 *   error needs a `key`; without one the caller handles `onImageError`.
 */
import { Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema, Stream } from "effect"
import { AvatarClasses } from "../core/classes.ts"
import type { MantineGradient, MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, getSpacing, type MantineRadius, type MantineSize, type MantineSpacing } from "../core/units.ts"
import { type PolymorphicProps, polymorphicRoot, renderRootWith } from "./UnstyledButton.ts"

export type AvatarVariant =
  | "filled"
  | "light"
  | "outline"
  | "transparent"
  | "white"
  | "default"
  | "gradient"
  | (string & {})

export type AvatarSelector = "root" | "image" | "placeholder"

export interface AvatarOptions<Msg>
  extends BoxProps, StylesApiProps<AvatarSelector>, ThemeProps, PolymorphicProps<Msg>
{
  /** `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key, any CSS color, or `"initials"` for a color picked from `name`. Defaults to gray. */
  readonly color?: string | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: AvatarVariant | undefined
  readonly src?: string | null | undefined
  /** The image's `alt`, and the placeholder's `title`. */
  readonly alt?: string | undefined
  /** A name whose initials fill the placeholder. */
  readonly name?: string | undefined
  /** Colors `color: "initials"` picks from. */
  readonly allowedInitialsColors?: ReadonlyArray<string> | undefined
  /** Extra attributes on the `<img>`, as Mantine's `imageProps`. */
  readonly imageProps?: Readonly<Record<string, string | undefined>> | undefined
  /** Inside an `AvatarGroup`: what Mantine reads from the group's context. */
  readonly withinGroup?: boolean | undefined
  /** Sent when the image fails to load (the avatar then shows its placeholder). */
  readonly onImageError?: NoInfer<Msg> | undefined
  /**
   * Mounts the `AvatarImage` child under this key, so a failed image falls
   * back to the placeholder by itself. Without one, handle `onImageError`.
   */
  readonly key?: string | undefined
}

/** Mantine's `getInitials`. */
export const getInitials = (name: string, limit = 2): string => {
  const splitted = name.split(" ")
  if (splitted.length === 1) return name.slice(0, limit).toUpperCase()
  return splitted.map((word) => word[0]).slice(0, limit).join("").toUpperCase()
}

const defaultInitialsColors = [
  "blue",
  "cyan",
  "grape",
  "green",
  "indigo",
  "lime",
  "orange",
  "pink",
  "red",
  "teal",
  "violet"
]

/** Mantine's `getInitialsColor`: a color picked by a hash of the name. */
export const getInitialsColor = (name: string, colors: ReadonlyArray<string> = defaultInitialsColors): string => {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash << 5) - hash + name.charCodeAt(i)
    hash |= 0
  }
  return colors[Math.abs(hash) % colors.length]!
}

export const avatarVars = (theme: MantineTheme, props: AvatarOptions<any>) => {
  const { size, radius, variant, gradient, color, autoContrast, name, allowedInitialsColors } = props
  const _color = color === "initials" && typeof name === "string" ? getInitialsColor(name, allowedInitialsColors) : color
  const colors = theme.variantColorResolver({
    color: _color || "gray",
    theme,
    gradient,
    variant: variant || "light",
    autoContrast
  })
  return {
    root: {
      "--avatar-size": getSize(size, "avatar-size"),
      "--avatar-radius": radius === undefined ? undefined : getRadius(radius),
      "--avatar-bg": _color || variant ? colors.background : undefined,
      "--avatar-color": _color || variant ? colors.color : undefined,
      "--avatar-bd": _color || variant ? colors.border : undefined
    }
  }
}

/** Mantine's `AvatarPlaceholderIcon`. */
export const AvatarPlaceholderIcon = <Msg>(h: Html.H<Msg>) =>
  h.svg
    .attrs({
      "data-avatar-placeholder-icon": "true",
      viewBox: "0 0 15 15",
      fill: "none",
      xmlns: "http://www.w3.org/2000/svg"
    })
    .children(
      h.path.attrs({
        d:
          "M0.877014 7.49988C0.877014 3.84219 3.84216 0.877045 7.49985 0.877045C11.1575 0.877045 14.1227 3.84219 14.1227 7.49988C14.1227 11.1575 11.1575 14.1227 7.49985 14.1227C3.84216 14.1227 0.877014 11.1575 0.877014 7.49988ZM7.49985 1.82704C4.36683 1.82704 1.82701 4.36686 1.82701 7.49988C1.82701 8.97196 2.38774 10.3131 3.30727 11.3213C4.19074 9.94119 5.73818 9.02499 7.50023 9.02499C9.26206 9.02499 10.8093 9.94097 11.6929 11.3208C12.6121 10.3127 13.1727 8.97172 13.1727 7.49988C13.1727 4.36686 10.6328 1.82704 7.49985 1.82704ZM10.9818 11.9787C10.2839 10.7795 8.9857 9.97499 7.50023 9.97499C6.01458 9.97499 4.71624 10.7797 4.01845 11.9791C4.97952 12.7272 6.18765 13.1727 7.49985 13.1727C8.81227 13.1727 10.0206 12.727 10.9818 11.9787ZM5.14999 6.50487C5.14999 5.207 6.20212 4.15487 7.49999 4.15487C8.79786 4.15487 9.84999 5.207 9.84999 6.50487C9.84999 7.80274 8.79786 8.85487 7.49999 8.85487C6.20212 8.85487 5.14999 7.80274 5.14999 6.50487ZM7.49999 5.10487C6.72679 5.10487 6.09999 5.73167 6.09999 6.50487C6.09999 7.27807 6.72679 7.90487 7.49999 7.90487C8.27319 7.90487 8.89999 7.27807 8.89999 6.50487C8.89999 5.73167 8.27319 5.10487 7.49999 5.10487Z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )

export const AvatarImageProps = Schema.Struct({ src: Schema.String })
export type AvatarImageProps = typeof AvatarImageProps.Type

/** The `src` whose image failed to load, if it's still the current one. */
export const AvatarImageModel = Schema.Struct({ failed: Schema.NullOr(Schema.String) })
export type AvatarImageModel = typeof AvatarImageModel.Type

export const AvatarImageMessage = UiSchema.TaggedEnum({
  FailedImage: { src: Schema.String },
  ChangedSource: { src: Schema.String }
})
export type AvatarImageMessage = typeof AvatarImageMessage.Type

export const AvatarImageEvents = UiSchema.TaggedEnum({ Failed: { src: Schema.String } })
export type AvatarImageEvents = typeof AvatarImageEvents.Type

/**
 * Whether an avatar's image failed: Mantine's `error` state. Its parts give
 * `failed` and the `image` part, which reports the `<img>`'s `error`.
 */
export const AvatarImage = Html.component({
  name: "AvatarImage",
  props: AvatarImageProps,
  model: AvatarImageModel,
  message: AvatarImageMessage,
  events: AvatarImageEvents,
  restore: false
}).make({
  init: () => ({ failed: null }),
  update: ($, message) =>
    AvatarImageMessage.match(message, {
      FailedImage: ({ src }) =>
        src === $.props.src ? $.evolve({ failed: src }).emit(AvatarImageEvents.Failed({ src })) : $.model,
      // A new `src` gets a fresh try, as Mantine's effect on `src`.
      ChangedSource: ({ src }) => $.model.failed !== null && $.model.failed !== src ? $.evolve({ failed: null }) : $.model
    }),
  subscriptions: ({ props }) => [
    Subscription.make("src", props.src, (src: string) => Stream.make(AvatarImageMessage.ChangedSource({ src })))
  ],
  parts: (p, model) => ({
    failed: model.failed === p.props.src,
    /** The `<img>`, reporting its `error`. */
    image: p.part((b) => b.on("error", AvatarImageMessage.FailedImage({ src: p.props.src })))
  })
})

export const Avatar = <Msg>(h: Html.H<Msg>, options: AvatarOptions<Msg> = {}) => {
  const props = useProps("Avatar", null, options)
  const { theme, src } = props
  const getStyles = createStyles<AvatarSelector, typeof props>({
    name: "Avatar",
    classes: AvatarClasses,
    props,
    varsResolver: avatarVars
  })
  const root = applyBox(polymorphicRoot(h, props.component, "div"), getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: [{ "within-group": props.withinGroup }, props.mod],
    box: props,
    theme
  })
  // The hole is the placeholder: the caller's children replace the initials
  // or the icon. While the image shows, children are dropped, as in Mantine.
  const placeholder = styled(h.span, getStyles, "placeholder", { attrs: { title: props.alt } })
  return placeholder.forward((node) => {
    const given = node.content !== undefined && node.content.length > 0
    const fallback = given
      ? node
      : node.children((typeof props.name === "string" && getInitials(props.name)) || AvatarPlaceholderIcon(h))
    if (!src) return renderRootWith(root.children(fallback), props.renderRoot)
    // Mantine spreads `imageProps` first, then the image's class, style, `src` and `alt`.
    const image = applyBox(h.img.attrs({ ...props.imageProps }), getStyles("image")).attrs({ src, alt: props.alt })
    if (props.key === undefined) {
      return renderRootWith(
        root.children(props.onImageError !== undefined ? image.on("error", props.onImageError) : image),
        props.renderRoot
      )
    }
    return renderRootWith(
      root.children(
        AvatarImage(h, {
          key: props.key,
          props: { src },
          onEmit: { Failed: () => props.onImageError },
          view: (avatarImage) => avatarImage.failed ? fallback : avatarImage.image(image)
        }) as unknown as View.Child<Msg, never>
      ),
      props.renderRoot
    )
  })
}

export type AvatarGroupSelector = "group"

export interface AvatarGroupOptions extends BoxProps, StylesApiProps<AvatarGroupSelector>, ThemeProps {
  /** Negative space between avatars: a theme spacing key, px or any CSS length. */
  readonly spacing?: MantineSpacing | undefined
}

export const AvatarGroup = <Msg>(h: Html.H<Msg>, options: AvatarGroupOptions = {}) => {
  const props = useProps("AvatarGroup", null, options)
  const getStyles = createStyles<AvatarGroupSelector, typeof props>({
    name: "AvatarGroup",
    classes: AvatarClasses,
    props,
    rootSelector: "group",
    varsResolver: (_, { spacing }) => ({ group: { "--ag-spacing": getSpacing(spacing) } })
  })
  return applyBox(h.div, getStyles("group"), { mod: props.mod, box: props, theme: props.theme })
}
