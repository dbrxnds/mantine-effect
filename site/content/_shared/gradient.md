## Gradient variant

When the `variant` option is `"gradient"`, you can control the gradient with the `gradient` option, which takes an object with `from`, `to` and `deg` properties. If `gradient` is not set, `{{component}}` uses `theme.defaultGradient`, which you can set on the [theme object](/theming/theme-object). `gradient` is ignored when `variant` is not `"gradient"`.

`variant: "gradient"` supports only linear gradients with two colors. For a more complex gradient, change `{{component}}`'s styles with the [Styles API](/styles/styles-api).
