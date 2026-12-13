import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import type { KcContext } from "../KcContext";
import type { I18n } from "../i18n";

/** app.gardsign.com's forgot-password panel (Tekentool's templates/user/Resetting/request.html.twig). */
export default function LoginResetPassword(props: PageProps<Extract<KcContext, { pageId: "login-reset-password.ftl" }>, I18n>) {
    const { kcContext, i18n, doUseDefaultCss, Template, classes } = props;
    const { url, auth, messagesPerField } = kcContext;
    const { msg } = i18n;
    const fieldError = messagesPerField.existsError("username") ? messagesPerField.get("username") : undefined;

    return (
        <Template kcContext={kcContext} i18n={i18n} doUseDefaultCss={doUseDefaultCss} classes={classes} displayMessage={fieldError === undefined} headerNode={msg("gsResetTitle")}>
            <form id="kc-reset-password-form" action={url.loginAction} method="post" className="au-form">
                <div className={fieldError === undefined ? "au-field" : "au-field has-error"}>
                    <label className="au-label" htmlFor="username">
                        {msg("gsResetEmail")}
                    </label>
                    <div className="au-control au-control--icon">
                        <span className="au-control__icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                <path d="M3.5 5.5h17v13h-17z"></path>
                                <path d="M3.5 6l8.5 6.5L20.5 6"></path>
                            </svg>
                        </span>
                        <input type="text" id="username" name="username" required className="form-control" autoComplete="username" autoFocus defaultValue={auth.attemptedUsername ?? ""} aria-invalid={fieldError !== undefined} />
                    </div>
                    {fieldError !== undefined && <p className="help-block" aria-live="polite" dangerouslySetInnerHTML={{ __html: kcSanitize(fieldError) }} />}
                </div>
                <button type="submit" className="au-submit">
                    {msg("gsResetSubmit")}
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                        <path d="M4 12h15M13 6l6 6-6 6"></path>
                    </svg>
                </button>
            </form>
            <p className="au-quiet">
                <a href={url.loginUrl}>{msg("gsLogin")}</a>
            </p>
        </Template>
    );
}

