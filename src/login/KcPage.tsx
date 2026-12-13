import { Suspense, lazy } from "react";
import type { KcContext } from "./KcContext";

// One jar, two looks; each client picks one in Keycloak (Clients > … > Login settings > Login theme).
// Each is its own chunk, so a page loads only its own CSS: gardsign none of yourgrow's Tailwind.
const KcPageYourgrow = lazy(() => import("./KcPageYourgrow"));
const KcPageGardsign = lazy(() => import("./gardsign/KcPageGardsign"));

export default function KcPage(props: { kcContext: KcContext }) {
    const { kcContext } = props;
    return <Suspense>{kcContext.themeName === "gardsign" ? <KcPageGardsign kcContext={kcContext} /> : <KcPageYourgrow kcContext={kcContext} />}</Suspense>;
}
