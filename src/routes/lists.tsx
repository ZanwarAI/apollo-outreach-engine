import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listProgressQueryOptions, companiesQueryOptions } from "@/lib/query-options";
import { ListCardsGrid } from "@/components/ListCardsGrid";

const ListsPage = () => {
  const { data: lists } = useQuery(listProgressQueryOptions);
  const { data: companies } = useQuery(companiesQueryOptions);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Lists</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          Outreach lists grouped by category
        </p>
      </div>

      {lists && companies && <ListCardsGrid lists={lists} companies={companies} />}
    </div>
  );
};

export const Route = createFileRoute("/lists")({
  component: ListsPage,
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([
      queryClient.prefetchQuery(listProgressQueryOptions),
      queryClient.prefetchQuery(companiesQueryOptions),
    ]);
  },
});
