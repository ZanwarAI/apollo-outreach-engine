import { createServerFn } from "@tanstack/react-start";
import type { ApolloRateSnapshot } from "@/lib/apollo/client";
import { getLastApolloRate } from "@/lib/apollo/client";

export interface ApolloRatePayload {
  rate: ApolloRateSnapshot | null;
}

export const fetchApolloRate = createServerFn({ method: "GET" }).handler(
  (): ApolloRatePayload => ({
    rate: getLastApolloRate(),
  }),
);
