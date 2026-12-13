import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { keycloakify } from "keycloakify/vite-plugin";

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react(),
        keycloakify({
            // keycloakify-starter: the yourgrow look (beige, the plant). gardsign: the app.gardsign.com
            // look (src/login/gardsign). One jar, both themes; each client picks one in Keycloak.
            themeName: ["keycloakify-starter", "gardsign"],
            accountThemeImplementation: "none"
        })
    ]
});
