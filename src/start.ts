import { createStart } from "@tanstack/react-start";
import { basicAuthMiddleware } from "./middleware/basic-auth";

export const startInstance = createStart(() => ({
  requestMiddleware: [basicAuthMiddleware],
}));
