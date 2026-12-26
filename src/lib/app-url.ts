/** An address on this app for redirects. Behind a proxy, `req.url` is the internal one, so the public APP_URL wins when set. */
export const appUrl = (path: string, req: { url: string }) => new URL(path, process.env.APP_URL || req.url);
