import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { auditViolationsQueryOptions } from "@/lib/query-options";
import { AuditChecks } from "@/components/AuditChecks";

const AuditPage = () => {
  const { data: violations } = useQuery(auditViolationsQueryOptions);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Audit</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          Compliance checks and violations
        </p>
      </div>

      {violations && <AuditChecks violations={violations} />}
    </div>
  );
};

export const Route = createFileRoute("/audit")({
  component: AuditPage,
  loader: async ({ context: { queryClient } }) => {
    await queryClient.prefetchQuery(auditViolationsQueryOptions);
  },
});
