# Changelog

## 12.0.5

- gardsign login theme (garDsign/garDnxt#1307): the sign-in, wrong-password and forgot-password screens are now identical to app.gardsign.com, on the app's own CSS (scripts/app-auth-css.mjs), its message banner and its moving backdrop; the gardsign pages no longer load the yourgrow theme's Tailwind, and Typekit loads by `<link>` instead of a CSS `@import`.
