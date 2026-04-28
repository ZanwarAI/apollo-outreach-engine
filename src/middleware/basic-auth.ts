import { createMiddleware } from "@tanstack/react-start";

// HTTP Basic Auth gate for deployed instances.
// When APP_PASSWORD is set, every server request (SSR, routes, server fns)
// must carry `Authorization: Basic <base64(":" + password)>`.
// When unset (local dev), the middleware no-ops.
export const basicAuthMiddleware = createMiddleware().server(async ({ next, request }) => {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    return next();
  }

  const expected = `Basic ${btoa(`:${password}`)}`;
  if (request.headers.get("authorization") !== expected) {
    return new Response("Authentication required", {
      headers: { "WWW-Authenticate": 'Basic realm="apollo-outreach"' },
      status: 401,
    });
  }
  return next();
});
