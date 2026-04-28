import { Link } from "@tanstack/react-router";
import { useState, useMemo, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef, ColumnFiltersState, SortingState } from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { Contact, List, Sequence } from "@/lib/types";
import { enrichContact } from "@/server/enrich";
import { enrollInSequence } from "@/server/enroll";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Loader2,
  Sparkles,
  ListPlus,
  ChevronDown,
} from "lucide-react";

const PAGE_SIZE = 50;

const SEQUENCE_KEYS = [
  { key: "cold_outreach", label: "Cold Outreach" },
  { key: "warm_outreach", label: "Warm Outreach" },
  { key: "academic", label: "Academic" },
  { key: "yale_alumni", label: "Yale Alumni" },
  { key: "policy_outreach", label: "Policy Outreach" },
];

const getStatusInfo = (
  c: Contact,
): {
  label: string;
  color: string;
  bg: string;
} => {
  if (c.is_blocked) {
    return { bg: "var(--danger-soft)", color: "var(--danger)", label: "Blocked" };
  }
  if (c.is_deny_list) {
    return { bg: "var(--danger-soft)", color: "var(--danger)", label: "Deny List" };
  }
  if (c.enriched_at) {
    return { bg: "var(--success-soft)", color: "var(--success)", label: "Enriched" };
  }
  if (!c.email) {
    return { bg: "var(--warning-soft)", color: "var(--warning)", label: "Pending" };
  }
  return { bg: "var(--bg-hover)", color: "var(--text-muted)", label: "Active" };
};

const getStatusSortKey = (c: Contact): string => {
  if (c.is_blocked) {
    return "a_blocked";
  }
  if (c.is_deny_list) {
    return "b_deny";
  }
  if (!c.email && !c.enriched_at) {
    return "c_pending";
  }
  if (c.enriched_at) {
    return "d_enriched";
  }
  return "e_active";
};

const sequenceColor = (key: string | undefined): string => {
  if (!key) {
    return "var(--text-dim)";
  }
  if (key.includes("yale")) {
    return "var(--info)";
  }
  if (key.includes("warm")) {
    return "var(--cyan)";
  }
  if (key.includes("academic")) {
    return "var(--accent)";
  }
  if (key.includes("policy")) {
    return "var(--warning)";
  }
  return "var(--success)";
};

const EnrichButton = ({ contactId }: { contactId: number }) => {
  const queryClient = useQueryClient();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => enrichContact({ data: contactId }),
    onSuccess: (res) => {
      if (res.success) {
        setDone(true);
        queryClient.invalidateQueries();
      } else {
        setError(res.error ?? "Failed");
      }
    },
  });

  if (done) {
    return (
      <span className="flex items-center gap-1 text-xs" style={{ color: "var(--success)" }}>
        <CheckCircle size={13} strokeWidth={2.5} />
        Done
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors"
        style={{
          background: "transparent",
          border: "1px solid var(--border)",
          color: mutation.isPending ? "var(--text-dim)" : "var(--warning)",
          cursor: mutation.isPending ? "not-allowed" : "pointer",
        }}
      >
        {mutation.isPending ? (
          <Loader2 size={12} className="animate-spin" />
        ) : (
          <Sparkles size={12} strokeWidth={2.2} />
        )}
        Enrich
      </button>
      {error && (
        <span className="text-[10px]" style={{ color: "var(--danger)" }}>
          {error}
        </span>
      )}
    </div>
  );
};

const EnrollDropdown = ({ contactId }: { contactId: number }) => {
  const queryClient = useQueryClient();
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (sequenceKey: string) => enrollInSequence({ data: { contactId, sequenceKey } }),
    onSuccess: (res) => {
      if (res.success) {
        setDone(true);
        queryClient.invalidateQueries();
      } else {
        setError(res.error ?? "Failed");
      }
    },
  });

  if (done) {
    return (
      <span className="flex items-center gap-1 text-xs" style={{ color: "var(--success)" }}>
        <CheckCircle size={13} strokeWidth={2.5} />
        Enrolled
      </span>
    );
  }

  const handleEnroll = (seqKey: string) => {
    setError(null);
    setOpen(false);
    mutation.mutate(seqKey);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        disabled={mutation.isPending}
        className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors"
        style={{
          background: "transparent",
          border: "1px solid var(--border)",
          color: mutation.isPending ? "var(--text-dim)" : "var(--accent)",
          cursor: mutation.isPending ? "not-allowed" : "pointer",
        }}
      >
        {mutation.isPending ? (
          <Loader2 size={12} className="animate-spin" />
        ) : (
          <ListPlus size={12} strokeWidth={2.2} />
        )}
        Enroll
        <ChevronDown size={10} />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-1 z-50 rounded-md py-1 shadow-lg"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            minWidth: 160,
          }}
        >
          {SEQUENCE_KEYS.map((s) => (
            <button
              type="button"
              key={s.key}
              onClick={() => handleEnroll(s.key)}
              className="block w-full text-left px-3 py-1.5 text-xs transition-colors"
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-secondary)",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
      {error && (
        <span className="text-[10px]" style={{ color: "var(--danger)" }}>
          {error}
        </span>
      )}
    </div>
  );
};

const columns: ColumnDef<Contact, unknown>[] = [
  {
    accessorFn: (row) => `${row.last_name ?? ""} ${row.first_name ?? ""}`,
    cell: ({ row }) => {
      const c = row.original;
      return (
        <div>
          <Link
            to="/contacts/$id"
            params={{ id: String(c.id) }}
            className="font-medium"
            style={{ color: "var(--text-primary)", textDecoration: "none" }}
          >
            {c.first_name} {c.last_name}
          </Link>
          {c.is_yale_alumni && (
            <span
              className="ml-1.5 inline-block rounded px-1 py-px text-[10px] font-bold"
              style={{ background: "var(--info-soft)", color: "var(--info)" }}
            >
              Y
            </span>
          )}
          {c.is_mib && (
            <span
              className="ml-1 inline-block rounded px-1 py-px text-[10px] font-bold"
              style={{ background: `${"#f97316"}1a`, color: "#f97316" }}
            >
              M
            </span>
          )}
        </div>
      );
    },
    header: "Name",
    id: "name",
  },
  {
    accessorFn: (row) => row.title ?? "",
    cell: ({ row }) => (
      <span style={{ color: "var(--text-secondary)", maxWidth: 180 }}>
        {row.original.title ?? "\u2014"}
      </span>
    ),
    header: "Title",
    id: "title",
  },
  {
    accessorFn: (row) => row.company_name ?? "",
    cell: ({ row }) => (
      <span style={{ color: "var(--text-secondary)" }}>
        {row.original.company_name ?? "\u2014"}
      </span>
    ),
    header: "Company",
    id: "company",
  },
  {
    accessorFn: (row) => row.email ?? "",
    cell: ({ row }) => {
      const c = row.original;
      return (
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: c.email ? "var(--success)" : "var(--danger)" }}
          />
          <span
            className="truncate"
            style={{
              color: c.email ? "var(--text-secondary)" : "var(--text-dim)",
              fontFamily: "var(--font-mono)",
              fontSize: 12,
            }}
          >
            {c.email ?? "\u2014"}
          </span>
        </div>
      );
    },
    header: "Email",
    id: "email",
  },
  {
    accessorFn: (row) => getStatusSortKey(row),
    cell: ({ row }) => {
      const status = getStatusInfo(row.original);
      return (
        <span
          className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold"
          style={{ background: status.bg, color: status.color }}
        >
          {status.label}
        </span>
      );
    },
    header: "Status",
    id: "status",
  },
  {
    accessorFn: (row) => row.sequence_key ?? "",
    cell: ({ row }) => {
      const c = row.original;
      return c.sequence_key ? (
        <span
          className="inline-block rounded-full px-2 py-0.5 text-[11px] font-medium"
          style={{
            background: `${sequenceColor(c.sequence_key)}14`,
            color: sequenceColor(c.sequence_key),
          }}
        >
          {c.sequence_key.replaceAll("_", " ")}
        </span>
      ) : (
        <span className="text-xs" style={{ color: "var(--text-dim)" }}>
          Not enrolled
        </span>
      );
    },
    header: "Sequence",
    id: "sequence",
  },
  {
    cell: ({ row }) => {
      const c = row.original;
      const canEnrich = !c.enriched_at && !c.is_blocked && !c.is_deny_list;
      const canEnroll = c.enriched_at && !c.sequence_id && !c.is_blocked && !c.is_deny_list;
      const isEnrolled = !!c.sequence_id;

      return (
        <>
          {canEnrich && <EnrichButton contactId={c.id} />}
          {canEnroll && <EnrollDropdown contactId={c.id} />}
          {isEnrolled && (
            <CheckCircle size={16} strokeWidth={2.2} style={{ color: "var(--success)" }} />
          )}
        </>
      );
    },
    enableSorting: false,
    header: "Actions",
    id: "actions",
  },
];

export const ContactsTable = ({
  contacts,
  lists,
  sequences,
  initialListFilter,
}: {
  contacts: Contact[];
  lists: List[];
  sequences: Sequence[];
  initialListFilter?: string;
}) => {
  const [sorting, setSorting] = useState<SortingState>([{ desc: false, id: "name" }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [listFilter, setListFilter] = useState(initialListFilter ?? "");
  const [seqFilter, setSeqFilter] = useState("");
  const [yaleOnly, setYaleOnly] = useState(false);
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [nullEmailOnly, setNullEmailOnly] = useState(false);

  const filteredData = useMemo(
    () =>
      contacts.filter((c) => {
        if (listFilter && String(c.list_id) !== listFilter) {
          return false;
        }
        if (seqFilter && String(c.sequence_id) !== seqFilter) {
          return false;
        }
        if (yaleOnly && !c.is_yale_alumni) {
          return false;
        }
        if (blockedOnly && !c.is_blocked) {
          return false;
        }
        if (nullEmailOnly && c.email !== null) {
          return false;
        }
        return true;
      }),
    [contacts, listFilter, seqFilter, yaleOnly, blockedOnly, nullEmailOnly],
  );

  const globalFilterFn = useCallback(
    (row: { original: Contact }, _columnId: string, filterValue: string) => {
      const q = filterValue.toLowerCase();
      const c = row.original;
      const haystack = [c.first_name, c.last_name, c.company_name, c.email, c.title]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    },
    [],
  );

  const table = useReactTable({
    columns,
    data: filteredData,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn,
    initialState: { pagination: { pageSize: PAGE_SIZE } },
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    state: { columnFilters, globalFilter, sorting },
  });

  const { pageIndex } = table.getState().pagination;
  const rowCount = table.getFilteredRowModel().rows.length;
  const rangeStart = pageIndex * PAGE_SIZE + 1;
  const rangeEnd = Math.min((pageIndex + 1) * PAGE_SIZE, rowCount);

  const resetPage = useCallback(() => table.setPageIndex(0), [table]);

  const onListFilterChange = (v: string) => {
    setListFilter(v);
    resetPage();
  };
  const onSeqFilterChange = (v: string) => {
    setSeqFilter(v);
    resetPage();
  };
  const onToggle = (setter: (fn: (prev: boolean) => boolean) => void) => () => {
    setter((prev) => !prev);
    resetPage();
  };

  const thStyle: React.CSSProperties = {
    borderBottom: "1px solid var(--border)",
    color: "var(--text-muted)",
    cursor: "pointer",
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.05em",
    padding: "10px 12px",
    textAlign: "left",
    textTransform: "uppercase",
    userSelect: "none",
    whiteSpace: "nowrap",
  };

  const tdStyle: React.CSSProperties = {
    borderBottom: "1px solid var(--border-subtle)",
    fontSize: 13,
    maxWidth: 220,
    overflow: "hidden",
    padding: "8px 12px",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  const canGoPrev = table.getCanPreviousPage();
  const canGoNext = table.getCanNextPage();

  return (
    <div>
      <div
        className="flex flex-wrap items-center gap-3 rounded-lg px-4 py-3 mb-4"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div className="relative">
          <Search
            size={14}
            strokeWidth={2}
            style={{
              color: "var(--text-dim)",
              left: 10,
              pointerEvents: "none",
              position: "absolute",
              top: "50%",
              transform: "translateY(-50%)",
            }}
          />
          <input
            type="text"
            placeholder="Search name, company, email..."
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value);
              resetPage();
            }}
            className="rounded-md py-1.5 text-sm outline-none"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
              paddingLeft: 32,
              paddingRight: 12,
              width: 260,
            }}
          />
        </div>

        <select
          value={listFilter}
          onChange={(e) => onListFilterChange(e.target.value)}
          className="rounded-md px-2 py-1.5 text-sm outline-none"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          <option value="">All Lists</option>
          {lists.map((l) => (
            <option key={l.id} value={String(l.id)}>
              {l.name}
            </option>
          ))}
        </select>

        <select
          value={seqFilter}
          onChange={(e) => onSeqFilterChange(e.target.value)}
          className="rounded-md px-2 py-1.5 text-sm outline-none"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          <option value="">All Sequences</option>
          {sequences.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onToggle(setYaleOnly)}
          className="rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
          style={{
            background: yaleOnly ? "var(--info-soft)" : "transparent",
            border: `1px solid ${yaleOnly ? "var(--info)" : "var(--border)"}`,
            color: yaleOnly ? "var(--info)" : "var(--text-dim)",
            cursor: "pointer",
          }}
        >
          Yale
        </button>
        <button
          type="button"
          onClick={onToggle(setBlockedOnly)}
          className="rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
          style={{
            background: blockedOnly ? "var(--danger-soft)" : "transparent",
            border: `1px solid ${blockedOnly ? "var(--danger)" : "var(--border)"}`,
            color: blockedOnly ? "var(--danger)" : "var(--text-dim)",
            cursor: "pointer",
          }}
        >
          Blocked
        </button>
        <button
          type="button"
          onClick={onToggle(setNullEmailOnly)}
          className="rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
          style={{
            background: nullEmailOnly ? "var(--warning-soft)" : "transparent",
            border: `1px solid ${nullEmailOnly ? "var(--warning)" : "var(--border)"}`,
            color: nullEmailOnly ? "var(--warning)" : "var(--text-dim)",
            cursor: "pointer",
          }}
        >
          No Email
        </button>

        <span
          className="ml-auto text-xs font-mono font-medium"
          style={{ color: "var(--text-muted)" }}
        >
          {rowCount} results
        </span>
      </div>

      <div className="glass-card overflow-x-auto">
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{
                      ...thStyle,
                      cursor: header.column.getCanSort() ? "pointer" : "default",
                    }}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {{ asc: " \u25B2", desc: " \u25BC" }[header.column.getIsSorted() as string] ??
                      ""}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{
                    ...tdStyle,
                    color: "var(--text-muted)",
                    padding: "32px 12px",
                    textAlign: "center",
                  }}
                >
                  No contacts match the current filters.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="group transition-colors"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      style={{
                        ...tdStyle,
                        ...(cell.column.id === "actions" ? { overflow: "visible" } : {}),
                      }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-between mt-3 px-1">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => table.previousPage()}
            className="flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              background: canGoPrev ? "var(--bg-card)" : "var(--bg-elevated)",
              border: "1px solid var(--border)",
              color: canGoPrev ? "var(--text-secondary)" : "var(--text-dim)",
              cursor: canGoPrev ? "pointer" : "not-allowed",
            }}
          >
            <ChevronLeft size={14} strokeWidth={2} />
            Prev
          </button>
          <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
            Showing {rangeStart}&ndash;{rangeEnd} of {rowCount}
          </span>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => table.nextPage()}
            className="flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              background: canGoNext ? "var(--bg-card)" : "var(--bg-elevated)",
              border: "1px solid var(--border)",
              color: canGoNext ? "var(--text-secondary)" : "var(--text-dim)",
              cursor: canGoNext ? "pointer" : "not-allowed",
            }}
          >
            Next
            <ChevronRight size={14} strokeWidth={2} />
          </button>
        </div>
      )}
    </div>
  );
};
