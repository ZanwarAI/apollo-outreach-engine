import { useNavigate } from "@tanstack/react-router";
import type { ListProgress, Company } from "@/lib/types";

const groupOrder = [
  "VC",
  "Startups",
  "Biotech",
  "Consulting",
  "Academic",
  "International",
  "Policy",
  "Conference",
];

const barColor = (pct: number): string => {
  if (pct > 80) {
    return "var(--success)";
  }
  if (pct >= 40) {
    return "var(--warning)";
  }
  return "var(--danger)";
};

export const ListCardsGrid = ({
  lists,
  companies,
}: {
  lists: ListProgress[];
  companies: Company[];
}) => {
  const navigate = useNavigate();

  const grouped = new Map<string, ListProgress[]>();
  for (const item of lists) {
    const { group } = item.list;
    if (!grouped.has(group)) {
      grouped.set(group, []);
    }
    grouped.get(group)?.push(item);
  }

  const sortedGroups = [...grouped.keys()].toSorted(
    (a, b) =>
      (groupOrder.includes(a) ? groupOrder.indexOf(a) : 99) -
      (groupOrder.includes(b) ? groupOrder.indexOf(b) : 99),
  );

  const companyByList = new Map<number, string[]>();
  for (const co of companies) {
    if (co.list_id === undefined || co.list_id === null) {
      continue;
    }
    if (!companyByList.has(co.list_id)) {
      companyByList.set(co.list_id, []);
    }
    const arr = companyByList.get(co.list_id);
    if (arr && arr.length < 5) {
      arr.push(co.name);
    }
  }

  return (
    <div className="space-y-8">
      {sortedGroups.map((group) => {
        const items = grouped.get(group) ?? [];
        return (
          <section key={group}>
            <h3 className="mb-3 text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
              {group}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const top5 = companyByList.get(item.list.id) ?? [];
                return (
                  <button
                    type="button"
                    key={item.list.id}
                    className="rounded-lg p-4 transition-colors cursor-pointer text-left"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border-subtle)",
                    }}
                    onClick={() =>
                      navigate({
                        search: { list: item.list.key },
                        to: "/contacts",
                      })
                    }
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = item.list.color)}
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.borderColor = "var(--border-subtle)")
                    }
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: item.list.color }}
                        />
                        <span
                          className="text-sm font-medium"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {item.list.name}
                        </span>
                      </div>
                      <span
                        className="text-xs font-semibold"
                        style={{ color: barColor(item.completion_pct) }}
                      >
                        {item.completion_pct}% with email
                      </span>
                    </div>

                    {item.list.description && (
                      <p className="mt-1 text-xs leading-snug" style={{ color: "var(--text-dim)" }}>
                        {item.list.description}
                      </p>
                    )}

                    <div
                      className="mt-2 overflow-hidden rounded-full"
                      style={{ background: "var(--border)", height: 4 }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          background: barColor(item.completion_pct),
                          width: `${item.completion_pct}%`,
                        }}
                      />
                    </div>

                    <div
                      className="mt-3 flex justify-between text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <span>{item.firm_count} firms</span>
                      <span>{item.contact_count} contacts</span>
                      <span>{item.enriched_count} with email</span>
                    </div>

                    {top5.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {top5.map((name) => (
                          <span
                            key={name}
                            className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              background: "var(--bg-elevated)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
};
