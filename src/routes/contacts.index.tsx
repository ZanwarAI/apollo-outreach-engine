import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  contactsQueryOptions,
  listsQueryOptions,
  sequencesQueryOptions,
} from "@/lib/query-options";
import { ContactsTable } from "@/components/ContactsTable";

const contactsSearchSchema = z.object({
  // oxlint-disable-next-line promise/valid-params, unicorn/no-useless-undefined -- Zod .catch(), not Promise.catch()
  list: z.string().optional().catch(undefined),
});

const ContactsPage = () => {
  const { list: initialList } = Route.useSearch();
  const { data: contacts } = useQuery(contactsQueryOptions);
  const { data: lists } = useQuery(listsQueryOptions);
  const { data: sequences } = useQuery(sequencesQueryOptions);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Contacts</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          {contacts?.length ?? 0} contacts in pipeline
        </p>
      </div>

      {contacts && lists && sequences && (
        <ContactsTable
          contacts={contacts}
          lists={lists}
          sequences={sequences}
          initialListFilter={initialList}
        />
      )}
    </div>
  );
};

export const Route = createFileRoute("/contacts/")({
  component: ContactsPage,
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([
      queryClient.prefetchQuery(contactsQueryOptions),
      queryClient.prefetchQuery(listsQueryOptions),
      queryClient.prefetchQuery(sequencesQueryOptions),
    ]);
  },
  validateSearch: contactsSearchSchema,
});
