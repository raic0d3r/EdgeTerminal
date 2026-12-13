/**
 * OAuth helpers for the cTrader login redirect.
 * Docs: https://help.ctrader.com/open-api/account-authentication/
 */

/** Short lived cookie that proves this browser started the login here. */
export const STATE_COOKIE = "et_ctrader_state";

const AUTH_URL = "https://id.ctrader.com/my/settings/openapi/grantingaccess/";

/** The app only reads data, so view-only access is enough. */
function scope(): string {
  return process.env.CTRADER_SCOPE?.trim() || "accounts";
}

export function authorizationUrl(input: { clientId: string; redirectUri: string }): string {
  const params = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    scope: scope(),
    product: "web",
  });
  return `${AUTH_URL}?${params.toString()}`;
}
