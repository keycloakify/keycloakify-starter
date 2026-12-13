import { Suspense, lazy } from "react";
import type { ClassKey } from "keycloakify/login";
import DefaultPage from "keycloakify/login/DefaultPage";
import type { KcContext } from "../KcContext";
import { useI18n } from "../i18n";
import Template from "./Template";
// In this chunk, not their own: the sign-in screen is the one nearly everyone sees, one round trip fewer.
import Login from "./Login";
import LoginResetPassword from "./LoginResetPassword";

const UserProfileFormFields = lazy(() => import("keycloakify/login/UserProfileFormFields"));

/**
 * The gardsign theme (app.gardsign.com's look). Sign-in and forgot-password are the app's own
 * screens; every other Keycloak page is Keycloak's markup in the app's panel, with the app's
 * classes on its fields and buttons.
 */
export default function KcPageGardsign(props: { kcContext: KcContext }) {
    const { kcContext } = props;
    const { i18n } = useI18n({ kcContext });

    return (
        <Suspense>
            {(() => {
                switch (kcContext.pageId) {
                    case "login.ftl":
                        return <Login {...{ kcContext, i18n, classes }} Template={Template} doUseDefaultCss={false} />;
                    case "login-reset-password.ftl":
                        return <LoginResetPassword {...{ kcContext, i18n, classes }} Template={Template} doUseDefaultCss={false} />;
                    default:
                        return <DefaultPage kcContext={kcContext} i18n={i18n} classes={classes} Template={Template} doUseDefaultCss={false} UserProfileFormFields={UserProfileFormFields} doMakeUserConfirmPassword={true} />;
                }
            })()}
        </Suspense>
    );
}

const classes = {
    kcFormClass: "au-form",
    kcFormGroupClass: "au-field",
    kcLabelWrapperClass: "au-labelrow",
    kcLabelClass: "au-label",
    kcInputClass: "form-control",
    kcInputErrorMessageClass: "help-block",
    kcInputGroup: "au-control au-control--eye",
    kcFormPasswordVisibilityButtonClass: "au-eye",
    kcFormPasswordVisibilityIconShow: "au-eye-icon",
    kcFormPasswordVisibilityIconHide: "au-eye-icon au-eye-icon--hide",
    kcButtonPrimaryClass: "au-submit",
    kcButtonDefaultClass: "au-secondary",
    kcFormOptionsWrapperClass: "au-quiet",
    kcFormSocialAccountListClass: "au-socials",
    kcCheckboxInputClass: "au-check"
} satisfies { [key in ClassKey]?: string };
