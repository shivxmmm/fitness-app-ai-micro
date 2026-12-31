const keycloakUrl = (import.meta.env.VITE_KEYCLOAK_URL || "http://localhost:8181").replace(/\/$/, "");
const keycloakRealm = import.meta.env.VITE_KEYCLOAK_REALM || "fitness-oauth2";
const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || "oauth2-pkce-client";
const redirectUri = (import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/$/, "");
const realmBase = `${keycloakUrl}/realms/${keycloakRealm}/protocol/openid-connect`;

export const authConfig = {
  clientId,
  authorizationEndpoint: `${realmBase}/auth`,
  tokenEndpoint: `${realmBase}/token`,
  logoutEndpoint: `${realmBase}/logout`,
  redirectUri,
  scope: "openid profile email",
  autoLogin: false,
  onRefreshTokenExpire: (event) => event.logIn(),
};
