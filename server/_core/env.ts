// Platform values are read at use time. See the Webdev service/authentication skills.
export const ENV = {
  get appId() { return process.env.MANUS_PROJECT_ID ?? ""; },
  get appUrl() { return process.env.APP_URL ?? "https://ayan-play.onrender.com"; },
  get betterAuthUrl() { return process.env.BETTER_AUTH_URL ?? process.env.APP_URL ?? "https://ayan-play.onrender.com"; },
  get cookieSecret() { return process.env.BETTER_AUTH_SECRET ?? process.env.MANUS_JWT_SECRET ?? ""; },
  get databaseUrl() { return process.env.DATABASE_URL ?? ""; },
  get oAuthServerUrl() { return process.env.MANUS_OAUTH_API_URL ?? ""; },
  // Preserve the legacy hint when supplied; otherwise roles remain application data.
  get ownerOpenId() { return process.env.OWNER_OPEN_ID ?? ""; },
  // Standalone-account owner: the username (lowercase) that gets the admin role on register.
  get adminUsername() { return (process.env.ADMIN_USERNAME ?? "").trim().toLowerCase(); },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  get forgeApiUrl() { return process.env.MANUS_API_URL ?? ""; },
  get forgeApiKey() { return process.env.MANUS_API_KEY ?? ""; },
};
