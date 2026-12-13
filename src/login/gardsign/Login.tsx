import { useReducer, useState } from "react";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import type { KcContext } from "../KcContext";
import type { I18n } from "../i18n";

/** The client whose own password form stays reachable from here (Tekentool's fallback login). */
const EDITOR_CLIENT_ID = "tekentool";

/**
 * The sign-in card of app.gardsign.com (Tekentool's templates/user/Security/login.html.twig), element
 * for element and class for class, with Keycloak's field names. After the app's "Account aanmaken"
 * come the ways in the app does not have: Google, Apple and, for the editor, its own password form.
 */
export default function Login(props: PageProps<Extract<KcContext, { pageId: "login.ftl" }>, I18n>) {
    const { kcContext, i18n, doUseDefaultCss, Template, classes } = props;
    const { social, realm, url, usernameHidden, login, auth, registrationDisabled, messagesPerField, client } = kcContext;
    const { msg, msgStr, advancedMsgStr } = i18n;

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isRevealed, toggleRevealed] = useReducer((v: boolean) => !v, false);

    const serverError = messagesPerField.existsError("username", "password") ? messagesPerField.getFirstError("username", "password") : undefined;
    // The app's words for a wrong e-mail or password (Symfony's "Invalid credentials."); anything else,
    // a locked or disabled account, keeps Keycloak's own message.
    const fieldError = serverError !== undefined && serverError === msgStr("invalidUserMessage") ? msgStr("gsInvalidCredentials") : serverError;
    const providers = social?.providers ?? [];
    // Only for the editor, and only when its client has a base URL in Keycloak (Clients > tekentool >
    // Home URL): the way back to Tekentool's own password form, for an account yourgrow does not know.
    // Keycloak's ClientBean has baseUrl; keycloakify's KcContext type leaves it out.
    const baseUrl = (client as { baseUrl?: string }).baseUrl;
    const editorPasswordUrl = client.clientId === EDITOR_CLIENT_ID && baseUrl ? `${baseUrl.replace(/\/+$/, "")}/inloggen?wachtwoord=1` : undefined;

    return (
        <Template kcContext={kcContext} i18n={i18n} doUseDefaultCss={doUseDefaultCss} classes={classes} displayMessage={fieldError === undefined} headerNode={null}>
            <h1 className="au-welcome">{msg("gsWelcome")}</h1>
            <p className="au-lead">{msg("gsLead")}</p>

            {realm.password && (
                <form id="kc-form-login" className="au-form" action={url.loginAction} method="post" onSubmit={() => setIsSubmitting(true)}>
                    {fieldError !== undefined && <p className="au-alert error-message" role="alert" dangerouslySetInnerHTML={{ __html: kcSanitize(fieldError) }} />}

                    {!usernameHidden && (
                        <div className="au-field">
                            <div className="au-control au-control--icon">
                                <input type="text" className="form-control username-input" id="username" name="username" defaultValue={login.username ?? ""} required placeholder=" " autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus aria-invalid={fieldError !== undefined} />
                                <label className="au-label" htmlFor="username">
                                    {msg("gsEmail")}
                                </label>
                                <span className="au-control__icon" aria-hidden="true">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                                        <rect x="3" y="5" width="18" height="14" rx="2.5"></rect>
                                        <path d="M3.5 7l8.5 6 8.5-6"></path>
                                    </svg>
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="au-field">
                        <div className="au-control au-control--eye">
                            <input type={isRevealed ? "text" : "password"} className="form-control password-input" id="password" name="password" required placeholder=" " autoComplete="current-password" autoFocus={usernameHidden} aria-invalid={fieldError !== undefined} />
                            <label className="au-label" htmlFor="password">
                                {msg("gsPassword")}
                            </label>
                            <button type="button" className={isRevealed ? "au-eye au-eye-on" : "au-eye"} aria-pressed={isRevealed} aria-label={msgStr(isRevealed ? "gsHidePassword" : "gsShowPassword")} onClick={toggleRevealed}>
                                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                    <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"></path>
                                    <circle cx="12" cy="12" r="2.6"></circle>
                                    <path className="au-eye-slash" d="M4 20L20 4"></path>
                                </svg>
                            </button>
                        </div>
                    </div>

                    {((realm.rememberMe && !usernameHidden) || realm.resetPasswordAllowed) && (
                        <div className="au-aside">
                            {realm.rememberMe && !usernameHidden && (
                                <label className="au-check" htmlFor="rememberMe">
                                    <input type="checkbox" id="rememberMe" name="rememberMe" defaultChecked={!!login.rememberMe} />
                                    <span className="au-check__box" aria-hidden="true">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                                            <path d="M20 6L9 17l-5-5"></path>
                                        </svg>
                                    </span>
                                    <span className="au-check__label">{msg("gsKeepSignedIn")}</span>
                                </label>
                            )}
                            {realm.resetPasswordAllowed && (
                                <a className="au-forgot" href={url.loginResetCredentialsUrl}>
                                    {msg("gsForgot")}
                                </a>
                            )}
                        </div>
                    )}

                    <input type="hidden" id="id-hidden-input" name="credentialId" value={auth.selectedCredential} />
                    <button type="submit" id="kc-login" name="login" className="au-submit" disabled={isSubmitting}>
                        {msg("gsSignIn")}
                    </button>
                </form>
            )}

            {realm.password && realm.registrationAllowed && !registrationDisabled && (
                <a className="au-secondary" href={url.registrationUrl}>
                    {msg("gsCreateAccount")}
                </a>
            )}
            {providers.map(p => (
                <a key={p.alias} id={`social-${p.alias}`} className="au-secondary" href={p.loginUrl}>
                    {msgStr("gsContinueWith", advancedMsgStr(p.displayName) || p.alias)}
                </a>
            ))}
            {editorPasswordUrl && (
                <a className="au-secondary" href={editorPasswordUrl}>
                    {msg("gsEditorPassword")}
                </a>
            )}
        </Template>
    );
}
