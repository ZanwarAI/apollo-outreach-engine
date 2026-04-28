import { queryOptions } from "@tanstack/react-query";
import { fetchApolloConnection } from "@/server/apollo-auth";
import { fetchApolloRate } from "@/server/apollo-rate";
import { getChat, listChats, listLeadDomains } from "@/server/chat";
import { fetchLlmStatus } from "@/server/llm";
import {
  fetchKpis,
  fetchListProgress,
  fetchAllContacts,
  fetchContactById,
  fetchContactLabels,
  fetchAllLists,
  fetchAllCompanies,
  fetchAllSequences,
  fetchContactsForSequence,
  fetchTemplatesForSequence,
  fetchAuditViolations,
  fetchBulletsForContact,
  fetchBlockedCompanies,
  fetchDenyListContacts,
} from "@/server/queries";

export const kpisQueryOptions = queryOptions({
  queryFn: () => fetchKpis(),
  queryKey: ["kpis"],
  staleTime: 60_000,
});

export const listProgressQueryOptions = queryOptions({
  queryFn: () => fetchListProgress(),
  queryKey: ["listProgress"],
  staleTime: 60_000,
});

export const contactsQueryOptions = queryOptions({
  queryFn: () => fetchAllContacts(),
  queryKey: ["contacts"],
  staleTime: 60_000,
});

export const contactQueryOptions = (id: number) =>
  queryOptions({
    queryFn: () => fetchContactById({ data: id }),
    queryKey: ["contacts", id],
    staleTime: 60_000,
  });

export const contactLabelsQueryOptions = (id: number) =>
  queryOptions({
    queryFn: () => fetchContactLabels({ data: id }),
    queryKey: ["contactLabels", id],
    staleTime: 60_000,
  });

export const listsQueryOptions = queryOptions({
  queryFn: () => fetchAllLists(),
  queryKey: ["lists"],
  staleTime: 60_000,
});

export const companiesQueryOptions = queryOptions({
  queryFn: () => fetchAllCompanies(),
  queryKey: ["companies"],
  staleTime: 60_000,
});

export const sequencesQueryOptions = queryOptions({
  queryFn: () => fetchAllSequences(),
  queryKey: ["sequences"],
  staleTime: 60_000,
});

export const contactsForSequenceQueryOptions = (sequenceId: number) =>
  queryOptions({
    queryFn: () => fetchContactsForSequence({ data: sequenceId }),
    queryKey: ["contactsForSequence", sequenceId],
    staleTime: 60_000,
  });

export const templatesForSequenceQueryOptions = (sequenceId: number) =>
  queryOptions({
    queryFn: () => fetchTemplatesForSequence({ data: sequenceId }),
    queryKey: ["templatesForSequence", sequenceId],
    staleTime: 60_000,
  });

export const auditViolationsQueryOptions = queryOptions({
  queryFn: () => fetchAuditViolations(),
  queryKey: ["auditViolations"],
  staleTime: 60_000,
});

export const bulletsQueryOptions = (contactId: number) =>
  queryOptions({
    queryFn: () => fetchBulletsForContact({ data: contactId }),
    queryKey: ["bullets", contactId],
    staleTime: 60_000,
  });

export const blockedCompaniesQueryOptions = queryOptions({
  queryFn: () => fetchBlockedCompanies(),
  queryKey: ["blockedCompanies"],
  staleTime: 60_000,
});

export const denyListContactsQueryOptions = queryOptions({
  queryFn: () => fetchDenyListContacts(),
  queryKey: ["denyListContacts"],
  staleTime: 60_000,
});

export const llmStatusQueryOptions = queryOptions({
  queryFn: () => fetchLlmStatus(),
  queryKey: ["llmStatus"],
  staleTime: 30_000,
});

export const apolloRateQueryOptions = queryOptions({
  queryFn: () => fetchApolloRate(),
  queryKey: ["apolloRate"],
  refetchInterval: 5000,
  staleTime: 2000,
});

export const apolloConnectionQueryOptions = queryOptions({
  queryFn: () => fetchApolloConnection(),
  queryKey: ["apolloConnection"],
  staleTime: 30_000,
});

export const leadDomainsQueryOptions = queryOptions({
  queryFn: () => listLeadDomains(),
  queryKey: ["leadDomains"],
  staleTime: 60_000,
});

export const chatsQueryOptions = queryOptions({
  queryFn: () => listChats({ data: undefined }),
  queryKey: ["chats"],
  staleTime: 10_000,
});

export const chatQueryOptions = (chatId: string) =>
  queryOptions({
    queryFn: () => getChat({ data: { chatId } }),
    queryKey: ["chat", chatId],
    staleTime: 2000,
  });
