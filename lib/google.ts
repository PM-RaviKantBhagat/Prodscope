/** Google sign-in (OAuth 2.0 with PKCE). Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET from Google Cloud. */
export const googleReady = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const GOOGLE_COOKIE = "ps_g";
export const redirectUri = (origin: string) => `${process.env.NEXT_PUBLIC_SITE_URL || origin}/api/auth/google/callback`;
