import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { companiesQueryOptions, listsQueryOptions } from "@/lib/query-options";
import { UniverseMap } from "@/components/UniverseMap";

const UniversePage = () => {
  const { data: companies } = useQuery(companiesQueryOptions);
  const { data: lists } = useQuery(listsQueryOptions);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Universe</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          Company network visualization
        </p>
      </div>

      {companies && lists && (
        <div style={{ height: "calc(100vh - 200px)" }}>
          <UniverseMap companies={companies} lists={lists} />
        </div>
      )}
    </div>
  );
};

export const Route = createFileRoute("/universe")({
  component: UniversePage,
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([
      queryClient.prefetchQuery(companiesQueryOptions),
      queryClient.prefetchQuery(listsQueryOptions),
    ]);
  },
});
