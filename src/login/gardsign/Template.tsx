import { useEffect, useState } from "react";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { TemplateProps } from "keycloakify/login/TemplateProps";
import { useSetClassName } from "keycloakify/tools/useSetClassName";
import { useInitialize } from "keycloakify/login/Template.useInitialize";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";
import bgLandUrl from "../assets/img/gs-bg-land.jpg";
import bgPortUrl from "../assets/img/gs-bg-port.jpg";
import "./app-auth.css";
import "./gardsign.css";

/** Where the app's own pages are (the settings menu, the footer). */
const APP = "https://app.gardsign.com";
const APP_LOCALES = ["nl", "en", "de"];

/**
 * The gardsign theme: app.gardsign.com's sign-in screens, markup for markup (Tekentool's
 * templates/user/Security/login.html.twig, resetting/request.html.twig and main/Header/auth*.html.twig)
 * on the app's own CSS (app-auth.css, generated from it). The sign-in page is the photograph with the
 * frosted card; every other page is the light panel of the app's forgot-password screen.
 */
export default function Template(props: TemplateProps<KcContext, I18n>) {
    const { displayMessage = true, headerNode, socialProvidersNode = null, infoNode = null, displayInfo = false, documentTitle, kcContext, i18n, doUseDefaultCss, children } = props;
    const { msg, msgStr, currentLanguage, enabledLanguages } = i18n;
    const { auth, url, message, isAppInitiatedAction, realm, pageId } = kcContext;

    useEffect(() => {
        document.title = documentTitle ?? msgStr("loginTitle", realm.displayName || "gardsign");
    }, []);

    useSetClassName({ qualifiedName: "html", className: undefined });
    useSetClassName({ qualifiedName: "body", className: "au-body" });

    const { isReadyToRender } = useInitialize({ kcContext, doUseDefaultCss });
    if (!isReadyToRender) {
        return null;
    }

    const solo = pageId === "login.ftl";
    const lang = APP_LOCALES.includes(currentLanguage.languageTag) ? currentLanguage.languageTag : "en";
    const showAttemptedUser = auth !== undefined && auth.showUsername && !auth.showResetCredentials;
    // As the app does: a sign-in error in the card, in red; anything else ("check your e-mail", a
    // notice) in the app's message banner above the card (Tekentool's main/Header/flash.html.twig).
    const shown = displayMessage && message !== undefined && (message.type !== "warning" || !isAppInitiatedAction) ? message : undefined;
    const alert = shown?.type === "error" && <p className="au-alert error-message" role="alert" dangerouslySetInnerHTML={{ __html: kcSanitize(shown.summary) }} />;
    const flash = shown !== undefined && shown.type !== "error" && <Flash tone={shown.type} html={kcSanitize(shown.summary)} i18n={i18n} />;

    return (
        <>
            <Nav lang={lang} i18n={i18n} languages={enabledLanguages} current={currentLanguage.languageTag} />

            {solo ? (
                <>
                    {/* The ground layer; auth-bg.js mounts the moving clip into it once the page is idle. */}
                    <div className="au-bg" aria-hidden="true" ref={el => void (el && import("./auth-bg.js"))} style={{ ["--au-bg-land" as string]: `url(${bgLandUrl})`, ["--au-bg-port" as string]: `url(${bgPortUrl})` }}>
                        <span className="au-bg__scrim" />
                    </div>
                    <div className="au au--solo">
                        {flash}
                        <div className="au-card au-card--solo">
                            {alert}
                            {children}
                            {socialProvidersNode}
                        </div>
                    </div>
                </>
            ) : (
                <div className="au au--narrow">
                    {flash}
                    <div className="au-card">
                        <div className="au-panel">
                            <div className="au-head">
                                <h1 className="au-head__title">{headerNode}</h1>
                                {pageId === "login-reset-password.ftl" && <p className="au-head__sub">{msg("gsResetLead")}</p>}
                                {showAttemptedUser && (
                                    <p className="au-head__sub">
                                        {auth.attemptedUsername} · <a href={url.loginRestartFlowUrl}>{msg("restartLoginTooltip")}</a>
                                    </p>
                                )}
                            </div>
                            {alert}
                            {children}
                            {auth !== undefined && auth.showTryAnotherWayLink && (
                                <form id="kc-select-try-another-way-form" action={url.loginAction} method="post">
                                    <input type="hidden" name="tryAnotherWay" value="on" />
                                    <p className="au-quiet">
                                        <button type="submit">
                                            {msg("doTryAnotherWay")}
                                        </button>
                                    </p>
                                </form>
                            )}
                            {socialProvidersNode}
                            {displayInfo && <div className="au-quiet">{infoNode}</div>}
                        </div>
                    </div>
                </div>
            )}

            <footer className="auf">
                <div className="auf__inner">
                    <p className="auf__tagline">{msg("gsTagline")}</p>
                    <p className="auf__legal">
                        © {new Date().getFullYear()} garDsign® · <a href={`${APP}/${lang}/page/30/privacy-policy`}>{msg("gsPrivacy")}</a>
                    </p>
                </div>
            </footer>
        </>
    );
}

const FLASH_ICONS = {
    success: (
        <>
            <path d="M21.5 11.1V12a9.5 9.5 0 1 1-5.6-8.7"></path>
            <polyline points="21.5 4.5 12 14 9.2 11.2"></polyline>
        </>
    ),
    warning: (
        <>
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"></path>
            <line x1="12" y1="9.2" x2="12" y2="13.4"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </>
    ),
    info: (
        <>
            <circle cx="12" cy="12" r="9.5"></circle>
            <line x1="12" y1="16.4" x2="12" y2="11.6"></line>
            <line x1="12" y1="7.8" x2="12.01" y2="7.8"></line>
        </>
    )
};

/** The app's message banner, one message, closable. */
function Flash(props: { tone: "success" | "warning" | "info"; html: string; i18n: I18n }) {
    const { tone, html, i18n } = props;
    const [closed, setClosed] = useState(false);
    if (closed) return null;
    const label = { success: "gsToneSuccess", warning: "gsToneWarning", info: "gsToneInfo" } as const;
    return (
        <div className="container fl-stack">
            <div className={`fl fl--${tone}`} role={tone === "warning" ? "alert" : "status"}>
                <span className="fl__icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                        {FLASH_ICONS[tone]}
                    </svg>
                </span>
                <div className="fl__body">
                    <span className="fl__tone">{i18n.msg(label[tone])}</span> <span dangerouslySetInnerHTML={{ __html: html }} />
                </div>
                <button type="button" className="fl__close" aria-label={i18n.msgStr("gsClose")} onClick={() => setClosed(true)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        </div>
    );
}

/** The app's order: Nederlands, English, Deutsch, then the rest as Keycloak lists them. */
const rank = (tag: string) => (APP_LOCALES.includes(tag) ? APP_LOCALES.indexOf(tag) : APP_LOCALES.length);

/** The app's auth bar: the wordmark home, and one settings button for the menu and the language. */
function Nav(props: { lang: string; i18n: I18n; languages: I18n["enabledLanguages"]; current: string }) {
    const { lang, i18n, languages, current } = props;
    const { msg, msgStr } = i18n;
    const [open, setOpen] = useState(false);

    // The app's own behaviour: a click anywhere else or Escape closes it.
    const toggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (open) return setOpen(false);
        setOpen(true);
        document.addEventListener("click", () => setOpen(false), { once: true });
    };

    return (
        <header className="aunav">
            <div className="aunav__inner">
                <a className="aunav__brand" href="https://gardsign.com/" rel="noopener noreferrer">
                    <span className="au-logo" role="img" aria-label="garDsign®" />
                </a>
                <div className="aunav__settings" onKeyDown={e => e.key === "Escape" && setOpen(false)}>
                    <button type="button" className="aunav__icon aunav__gear" id="aunav-gear" aria-expanded={open} aria-controls="aunav-pop" title={msgStr("gsSettings")} aria-label={msgStr("gsSettings")} onClick={toggle}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="3.2" />
                            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.7 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.7a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09A1.7 1.7 0 0 0 21 10.1h.09a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.56 1.03z" />
                        </svg>
                    </button>
                    <div className="aunav__pop" id="aunav-pop" hidden={!open} onClick={e => e.stopPropagation()}>
                        <div className="aunav__group aunav__group--links">
                            <p className="aunav__grouptitle">{msg("gsMenu")}</p>
                            <a className="aunav__popitem" href={`${APP}/${lang}/accounts/wizard/gardener`}>
                                {msg("gsPackages")}
                            </a>
                            <a className="aunav__popitem" href="https://www.gardsign.com/cursusaanbod/" target="_blank" rel="noopener noreferrer">
                                {msg("gsCourses")}
                            </a>
                            <a className="aunav__popitem" href="https://www.gardsign.com/beplanting/" target="_blank" rel="noopener noreferrer">
                                {msg("gsPlants")}
                            </a>
                        </div>
                        {languages.length > 1 && (
                            <div className="aunav__group">
                                <p className="aunav__grouptitle">{msg("gsLanguage")}</p>
                                <div className="aunav__langs">
                                    {[...languages].sort((a, b) => rank(a.languageTag) - rank(b.languageTag)).map(({ languageTag, label, href }) => (
                                        <a key={languageTag} href={href} lang={languageTag} className={languageTag === current ? "aunav__lang is-active" : "aunav__lang"} aria-current={languageTag === current ? "true" : undefined}>
                                            {label}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                        <div className="aunav__group aunav__group--row">
                            <a className="aunav__icon" href={`${APP}/${lang}/search`} title={msgStr("gsSearch")} aria-label={msgStr("gsSearch")}>
                                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                    <circle cx="11" cy="11" r="7" />
                                    <path d="M20 20l-4-4" />
                                </svg>
                            </a>
                            <a className="aunav__icon" href={`${APP}/${lang}/helpcentrum`} title={msgStr("gsHelp")} aria-label={msgStr("gsHelp")}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="9.5" />
                                    <path d="M9.5 9.5a2.6 2.6 0 1 1 3.4 2.5c-.6.2-.9.8-.9 1.4v.4M12 17.2v.2" />
                                </svg>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
