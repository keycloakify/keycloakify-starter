<p align="center">
    <i>🚀 <a href="https://keycloakify.dev">Keycloakify</a> v11 starter 🚀</i>
    <br/>
    <br/>
</p>

# Quick start

```bash
git clone https://github.com/keycloakify/keycloakify-starter
cd keycloakify-starter
yarn install # Or use an other package manager, just be sure to delete the yarn.lock if you use another package manager.
```

# Testing the theme locally

[Documentation](https://docs.keycloakify.dev/testing-your-theme)

# How to customize the theme

[Documentation](https://docs.keycloakify.dev/customization-strategies)

# Building the theme

You need to have [Maven](https://maven.apache.org/) installed to build the theme (Maven >= 3.1.1, Java >= 7).  
The `mvn` command must be in the $PATH.

-   On macOS: `brew install maven`
-   On Debian/Ubuntu: `sudo apt-get install maven`
-   On Windows: `choco install openjdk` and `choco install maven` (Or download from [here](https://maven.apache.org/download.cgi))

```bash
npm run build-keycloak-theme
```

Note that by default Keycloakify generates multiple .jar files for different versions of Keycloak.  
You can customize this behavior, see documentation [here](https://docs.keycloakify.dev/targeting-specific-keycloak-versions).

# E-mail theme

`src/email` is the theme for the mails Keycloak sends itself. Keycloakify bundles it as the `email` theme of every
theme name in `vite.config.ts`. A realm uses it when **Realm settings > Themes > Email theme** is `keycloakify-starter`
(or `gardsign`: the same files).

-   `theme.properties`: `parent=base`, so every mail we did not write keeps Keycloak's own text, in our layout.
-   `html/template.ftl`: the layout around every HTML mail (tables and inline styles, for Outlook and Gmail).
-   `messages/messages_{nl,en,de,fr}.properties`: our text for the three mails customers get: `emailVerification*`
    (confirm your e-mail address), `passwordReset*` (choose a new password) and `executeActions*` (finish your account).
    Only ASCII or `\uXXXX`, and `''` for an apostrophe.

**One realm, two looks.** Keycloak has one e-mail theme per realm and the yourgrow realm serves garDsign and yourgardn.
So the texts name no brand, and the layout is garDsign's unless the link in the mail is for a client listed in
`yourgrowClients` (`theme.properties`): then it is yourgrow's. Only mails from the login pages themselves (sign up,
forgot password) carry the client in their link. A mail an administrator or another system asks Keycloak to send
(`execute-actions-email`, `send-verify-email`) does not, and gets the garDsign layout.

**The admin counts these mails by subject.** gardnxt-admin's Mails page lists them (read-only) and matches Brevo's log
by subject, from `KeycloakMails.java` in gardnxt-admin-backend. Change a subject here and there.

**Check a change in a real Keycloak before releasing.** A FreeMarker error in this theme stops sign-up mails. Build the
jar, start Keycloak with it and a mail catcher, and send each mail to a test user in a test realm:

```bash
npm run build-keycloak-theme
docker network create kc-mailtest
docker run -d --name kc-mailtest-mailpit --network kc-mailtest -p 127.0.0.1:18025:8025 axllent/mailpit
docker run -d --name kc-mailtest-kc --network kc-mailtest -p 127.0.0.1:18080:8080 \
    -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
    -e JAVA_OPTS_APPEND="-XX:UseSVE=0" \
    -v "$PWD/dist_keycloak/keycloak-theme-for-kc-all-other-versions.jar":/opt/keycloak/providers/keycloak-theme.jar:ro \
    quay.io/keycloak/keycloak:26.1.0 start-dev
```

(`-XX:UseSVE=0` is only needed on Apple Silicon, where this Keycloak's Java otherwise crashes at start.) Then, in
http://127.0.0.1:18080 (admin/admin): make a realm with Email theme `keycloakify-starter` and SMTP host
`kc-mailtest-mailpit`, port 1025; add a user with an e-mail address; use **Credentials > Credential reset** and the
login page's "Forgot password"; read the mails at http://127.0.0.1:18025. Afterwards:
`docker rm -f kc-mailtest-kc kc-mailtest-mailpit && docker network rm kc-mailtest`.

# GitHub Actions

The starter comes with a generic GitHub Actions workflow that builds the theme and publishes
the jars [as GitHub releases artifacts](https://github.com/keycloakify/keycloakify-starter/releases/tag/v10.0.0).  
To release a new version **just update the `package.json` version and push**.

To enable the workflow go to your fork of this repository on GitHub then navigate to:
`Settings` > `Actions` > `Workflow permissions`, select `Read and write permissions`.
