# Changelog

## 12.0.6

- E-mail theme (`src/email`): the mails the login sends itself (confirm your e-mail address, choose a new password, finish your account) get our own layout and our own text in nl, en, de and fr. It is bundled as the `email` theme of both theme names; a realm uses it once **Realm settings > Themes > Email theme** is set to `keycloakify-starter`. Until then nothing changes. See "E-mail theme" in the README.

## 12.0.5

- gardsign login theme (garDsign/garDnxt#1307): the sign-in, wrong-password and forgot-password screens are now identical to app.gardsign.com, on the app's own CSS (scripts/app-auth-css.mjs), its message banner and its moving backdrop; the gardsign pages no longer load the yourgrow theme's Tailwind, and Typekit loads by `<link>` instead of a CSS `@import`.
