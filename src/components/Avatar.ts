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
 * Declared divergences: Mantine falls back to the placeholder when the image
 * fails to load (internal state); the port is stateless, so it renders the
 * `<img>` whenever `src` is set — send `onImageError` and drop `src` to show
 * the placeholder. React context tells an Avatar it's in a group; here pass
 * `withinGroup: true`. `component` (polymorphism) isn't supported.
 */
import type { Html } from "@effect/ui/html"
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

export interface AvatarOptions<Msg> extends BoxProps, StylesApiProps<AvatarSelector>, ThemeProps {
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
  /** The message the `<img>` sends when it fails to load. */
  readonly onImageError?: NoInfer<Msg> | undefined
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

export const avatarVars = (theme: MantineTheme, props: AvatarOptions<unknown>) => {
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

export const Avatar = <Msg>(h: Html.H<Msg>, options: AvatarOptions<Msg> = {}) => {
  const props = useProps("Avatar", null, options)
  const { theme, src } = props
  const getStyles = createStyles<AvatarSelector, typeof props>({
    name: "Avatar",
    classes: AvatarClasses,
    props,
    varsResolver: avatarVars
  })
  const root = applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: [{ "within-group": props.withinGroup }, props.mod],
    box: props,
    theme
  })
  // The hole is the placeholder: the caller's children replace the initials
  // or the icon. With a `src`, the image is shown and children are dropped,
  // as in Mantine.
  const placeholder = styled(h.span, getStyles, "placeholder", { attrs: { title: props.alt } })
  return placeholder.forward((node) => {
    if (src) {
      const image = styled(h.img, getStyles, "image", { attrs: { ...props.imageProps, src, alt: props.alt } })
      return root.children(props.onImageError !== undefined ? image.on("error", props.onImageError) : image)
    }
    const given = node.content !== undefined && node.content.length > 0
    return root.children(
      given ? node : node.children((typeof props.name === "string" && getInitials(props.name)) || AvatarPlaceholderIcon(h))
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
