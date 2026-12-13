import type { Meta, StoryObj } from "@storybook/react";
import { createKcPageStory } from "../KcPageStory";

const { KcPageStory: LoginStory } = createKcPageStory({ pageId: "login.ftl" });
const { KcPageStory: RegisterStory } = createKcPageStory({ pageId: "register.ftl" });
const { KcPageStory: ResetStory } = createKcPageStory({ pageId: "login-reset-password.ftl" });

const meta = {
    title: "gardsign/login.ftl",
    component: LoginStory
} satisfies Meta<typeof LoginStory>;

export default meta;

type Story = StoryObj<typeof meta>;

const providers = [
    { alias: "google", providerId: "google", displayName: "Google", loginUrl: "#", iconClasses: "" },
    { alias: "apple", providerId: "apple", displayName: "Apple", loginUrl: "#", iconClasses: "" }
];

/** As app.gardsign.com's editor sees it: its client has a Home URL, so its own password form is offered. */
export const Editor: Story = {
    render: () => (
        <LoginStory
            kcContext={{
                themeName: "gardsign",
                locale: { currentLanguageTag: "nl" },
                client: { clientId: "tekentool", baseUrl: "https://app.gardsign.com" } as never,
                social: { providers, displayInfo: true },
                realm: { registrationAllowed: true, rememberMe: true, resetPasswordAllowed: true }
            }}
        />
    )
};

export const Website: Story = {
    render: () => (
        <LoginStory
            kcContext={{
                themeName: "gardsign",
                locale: { currentLanguageTag: "en" },
                client: { clientId: "gardsign-web" },
                social: { providers, displayInfo: true },
                realm: { registrationAllowed: true, rememberMe: true, resetPasswordAllowed: true }
            }}
        />
    )
};

export const WrongPassword: Story = {
    render: () => (
        <LoginStory
            kcContext={{
                themeName: "gardsign",
                login: { username: "tuin@example.com" },
                realm: { registrationAllowed: true, rememberMe: true, resetPasswordAllowed: true },
                messagesPerField: {
                    existsError: (fieldName: string, ...others: string[]) => [fieldName, ...others].some(f => f === "username" || f === "password"),
                    get: (fieldName: string) => (fieldName === "username" || fieldName === "password" ? "Ongeldige gebruikersnaam of wachtwoord." : "")
                }
            }}
        />
    )
};

export const Register: Story = {
    render: () => <RegisterStory kcContext={{ themeName: "gardsign" }} />
};

export const ResetPassword: Story = {
    render: () => <ResetStory kcContext={{ themeName: "gardsign" }} />
};
