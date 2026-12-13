/* eslint-disable @typescript-eslint/no-unused-vars */
import { i18nBuilder } from "keycloakify/login";
import type { ThemeName } from "../kc.gen";

/**
 * The `gs*` messages are the gardsign theme's own: the words of app.gardsign.com's sign-in and
 * forgot-password screens, as the app shows them in each language. Keycloak's own messages cover the rest.
 *
 * @see: https://docs.keycloakify.dev/features/i18n
 */
const { useI18n, ofTypeI18n } = i18nBuilder
    .withThemeName<ThemeName>()
    .withCustomTranslations({
        en: {
            gsWelcome: "Welcome back",
            gsLead: "Continue with your garden projects.",
            gsEmail: "Email address",
            gsPassword: "Password",
            gsShowPassword: "Show password",
            gsHidePassword: "Hide password",
            gsKeepSignedIn: "Keep me signed in",
            gsForgot: "Forgot your password?",
            gsSignIn: "Sign-in",
            gsCreateAccount: "Create an account",
            gsContinueWith: "Continue with {0}",
            gsEditorPassword: "Sign in with your drawing tool password",
            gsSettings: "Settings",
            gsLanguage: "Language",
            gsSearch: "Search",
            gsHelp: "Helpcenter",
            gsTagline: "Easily create your own garden design",
            gsPrivacy: "Privacy",
            gsResetTitle: "Retrieve a new password",
            gsResetLead: "Enter your email address and we will send you a link to choose a new password.",
            gsResetEmail: "Email address:",
            gsResetSubmit: "Reset password",
            gsLogin: "Login",
            gsToneSuccess: "Success",
            gsToneError: "Error",
            gsToneWarning: "Warning",
            gsToneInfo: "Notice",
            gsClose: "Close",
            gsInvalidCredentials: "Invalid credentials.",
            gsMenu: "Menu",
            gsPackages: "Packages",
            gsCourses: "Courses",
            gsPlants: "PlantEncyclopedia"
        },
        nl: {
            gsWelcome: "Welkom terug",
            gsLead: "Ga verder met je tuinprojecten.",
            gsEmail: "E-mailadres",
            gsPassword: "Wachtwoord",
            gsShowPassword: "Wachtwoord tonen",
            gsHidePassword: "Wachtwoord verbergen",
            gsKeepSignedIn: "Ingelogd blijven",
            gsForgot: "Wachtwoord vergeten?",
            gsSignIn: "Inloggen",
            gsCreateAccount: "Account aanmaken",
            gsContinueWith: "Doorgaan met {0}",
            gsEditorPassword: "Inloggen met je tekentool-wachtwoord",
            gsSettings: "Instellingen",
            gsLanguage: "Taal",
            gsSearch: "Zoeken",
            gsHelp: "Helpcenter",
            gsTagline: "Eenvoudig je eigen tuinontwerp maken",
            gsPrivacy: "Privacy",
            gsResetTitle: "Vraag een nieuw wachtwoord aan",
            gsResetLead: "Vul je e-mailadres in, dan sturen we je een link om een nieuw wachtwoord te kiezen.",
            gsResetEmail: "E-mailadres:",
            gsResetSubmit: "Reset wachtwoord",
            gsLogin: "Inloggen",
            gsToneSuccess: "Gelukt",
            gsToneError: "Fout",
            gsToneWarning: "Waarschuwing",
            gsToneInfo: "Melding",
            gsClose: "Sluiten",
            gsInvalidCredentials: "Ongeldige inloggegevens.",
            gsMenu: "Menu",
            gsPackages: "Pakketten",
            gsCourses: "Cursus aanbod",
            gsPlants: "PlantEncyclopedie"
        },
        de: {
            gsWelcome: "Willkommen zurück",
            gsLead: "Weiter mit deinen Gartenprojekten.",
            gsEmail: "E-Mail-Adresse",
            gsPassword: "Passwort",
            gsShowPassword: "Passwort anzeigen",
            gsHidePassword: "Passwort verbergen",
            gsKeepSignedIn: "Angemeldet bleiben",
            gsForgot: "Passwort vergessen?",
            gsSignIn: "Anmelden",
            gsCreateAccount: "Konto erstellen",
            gsContinueWith: "Weiter mit {0}",
            gsEditorPassword: "Mit deinem Zeichentool-Passwort anmelden",
            gsSettings: "Einstellungen",
            gsLanguage: "Sprache",
            gsSearch: "Suchen",
            gsHelp: "Hilfszentrum",
            gsTagline: "Erstellen Sie ganz einfach Ihren eigenen Gartenentwurf",
            gsPrivacy: "Datenschutz",
            gsResetTitle: "Neues Passwort anfordern",
            gsResetLead: "Gib deine E-Mail-Adresse ein, dann senden wir dir einen Link, um ein neues Passwort zu wählen.",
            gsResetEmail: "E-Mail Adresse:",
            gsResetSubmit: "Passwort zurücksetzen",
            gsLogin: "Anmelden",
            gsToneSuccess: "Erfolg",
            gsToneError: "Fehler",
            gsToneWarning: "Warnung",
            gsToneInfo: "Hinweis",
            gsClose: "Schließen",
            gsInvalidCredentials: "Fehlerhafte Zugangsdaten.",
            gsMenu: "Menu",
            gsPackages: "Pakete",
            gsCourses: "Kurse",
            gsPlants: "Pflanzenenzyklopädie"
        }
    })
    .build();

type I18n = typeof ofTypeI18n;

export { useI18n, type I18n };
