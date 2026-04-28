import { createServerFn } from "@tanstack/react-start";
import { deleteToken, getConnectionStatus } from "@/lib/apollo/token";
import type { ApolloConnectionStatus } from "@/lib/apollo/token";

export const fetchApolloConnection = createServerFn({ method: "GET" }).handler(
  (): ApolloConnectionStatus => getConnectionStatus(),
);

export const disconnectApollo = createServerFn({ method: "POST" }).handler(
  (): ApolloConnectionStatus => {
    deleteToken();
    return getConnectionStatus();
  },
);
