import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  contactQueryOptions,
  contactLabelsQueryOptions,
  bulletsQueryOptions,
} from "@/lib/query-options";
import { ContactEnrichButton, ContactEnrollDropdown } from "@/components/ContactActions";
import type { Contact } from "@/lib/types";
import {
  Mail,
  Briefcase,
  MapPin,
  ExternalLink,
  Calendar,
  Tag,
  ArrowLeft,
  ShieldAlert,
  Ban,
} from "lucide-react";

const EMAIL_STATUS_COLOR: Record<string, string> = {
  extrapolated: "var(--warning)",
  unavailable: "var(--danger)",
  verified: "var(--success)",
};

const ContactDetailFields = ({ contact }: { contact: Contact }) => (
  <div className="space-y-3">
    {contact.email && (
      <div className="flex items-center gap-2 text-sm">
        <Mail size={14} style={{ color: "var(--text-dim)" }} />
        <span style={{ color: "var(--text-secondary)" }}>{contact.email}</span>
        {contact.email_status && (
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{ color: EMAIL_STATUS_COLOR[contact.email_status] ?? "var(--text-dim)" }}
          >
            {contact.email_status}
          </span>
        )}
      </div>
    )}
    {contact.company_name && (
      <div className="flex items-center gap-2 text-sm">
        <Briefcase size={14} style={{ color: "var(--text-dim)" }} />
        <span style={{ color: "var(--text-secondary)" }}>{contact.company_name}</span>
        {contact.list_name && (
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-medium"
            style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}
          >
            {contact.list_name}
          </span>
        )}
      </div>
    )}
    {contact.city && (
      <div className="flex items-center gap-2 text-sm">
        <MapPin size={14} style={{ color: "var(--text-dim)" }} />
        <span style={{ color: "var(--text-secondary)" }}>{contact.city}</span>
      </div>
    )}
    {contact.linkedin_url && (
      <div className="flex items-center gap-2 text-sm">
        <ExternalLink size={14} style={{ color: "var(--text-dim)" }} />
        <a
          href={contact.linkedin_url}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "var(--accent)" }}
        >
          LinkedIn Profile
        </a>
      </div>
    )}
    {contact.enriched_at && (
      <div className="flex items-center gap-2 text-sm">
        <Calendar size={14} style={{ color: "var(--text-dim)" }} />
        <span style={{ color: "var(--text-muted)" }}>
          Enriched {new Date(contact.enriched_at).toLocaleDateString()}
        </span>
      </div>
    )}
  </div>
);

const ContactProfileCard = ({
  contact,
  labels,
}: {
  contact: Contact;
  labels: string[] | undefined;
}) => {
  const canEnrich =
    !contact.enriched_at &&
    !contact.is_blocked &&
    !contact.is_deny_list &&
    !!contact.apollo_person_id;
  const canEnroll = !contact.is_blocked && !contact.is_deny_list;

  return (
    <div
      className="flex-1 rounded-lg p-6"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">
            {contact.first_name} {contact.last_name}
          </h1>
          {contact.title && (
            <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
              {contact.title}
            </p>
          )}
          {contact.headline && (
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
              {contact.headline}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {contact.is_blocked && (
            <span
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ background: "var(--danger-soft)", color: "var(--danger)" }}
            >
              <Ban size={11} /> Blocked
            </span>
          )}
          {contact.is_deny_list && (
            <span
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ background: "var(--danger-soft)", color: "var(--danger)" }}
            >
              <ShieldAlert size={11} /> Deny List
            </span>
          )}
        </div>
      </div>

      <ContactDetailFields contact={contact} />

      {labels && labels.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {labels.map((label) => (
            <span
              key={label}
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                color: "var(--text-secondary)",
              }}
            >
              <Tag size={10} />
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-6 pt-4" style={{ borderTop: "1px solid var(--border-subtle)" }}>
        <div className="flex items-center gap-3 text-sm">
          <span style={{ color: "var(--text-dim)" }}>Sequence:</span>
          <span style={{ color: "var(--text-secondary)" }}>
            {contact.sequence_key ?? "Not enrolled"}
          </span>
        </div>
      </div>

      <div
        className="mt-6 pt-4 flex items-center gap-3"
        style={{ borderTop: "1px solid var(--border-subtle)" }}
      >
        {canEnrich && <ContactEnrichButton contactId={contact.id} />}
        {canEnroll && <ContactEnrollDropdown contactId={contact.id} />}
      </div>
    </div>
  );
};

const ContactDetailPage = () => {
  const { id } = Route.useParams();
  const numId = Number(id);
  const { data: contact } = useQuery(contactQueryOptions(numId));
  const { data: labels } = useQuery(contactLabelsQueryOptions(numId));
  const { data: bullets } = useQuery(bulletsQueryOptions(numId));

  if (!contact) {
    return null;
  }

  return (
    <div>
      <Link
        to="/contacts"
        className="inline-flex items-center gap-1.5 text-sm font-medium mb-6"
        style={{ color: "var(--text-muted)" }}
      >
        <ArrowLeft size={14} />
        Back to contacts
      </Link>

      <div className="flex flex-col gap-6 lg:flex-row">
        <ContactProfileCard contact={contact} labels={labels} />

        {bullets && (
          <div
            className="w-full lg:w-80 rounded-lg p-5"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <h3
              className="text-xs font-semibold uppercase tracking-wider mb-3"
              style={{ color: "var(--text-dim)" }}
            >
              Email Talking Points
            </h3>
            <ul className="space-y-2">
              {[bullets.bullet_1, bullets.bullet_2, bullets.bullet_3].filter(Boolean).map((b) => (
                <li
                  key={b}
                  className="text-sm pl-3"
                  style={{
                    borderLeft: "2px solid var(--accent)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {b}
                </li>
              ))}
            </ul>
            {bullets.ask && (
              <div className="mt-4">
                <div
                  className="text-[10px] font-semibold uppercase tracking-wider mb-1"
                  style={{ color: "var(--text-dim)" }}
                >
                  Ask
                </div>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  {bullets.ask}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const Route = createFileRoute("/contacts/$id")({
  component: ContactDetailPage,
  loader: async ({ context: { queryClient }, params }) => {
    const id = Number(params.id);
    const contact = await queryClient.ensureQueryData(contactQueryOptions(id));
    if (!contact) {
      throw notFound();
    }
    await Promise.all([
      queryClient.prefetchQuery(contactLabelsQueryOptions(id)),
      queryClient.prefetchQuery(bulletsQueryOptions(id)),
    ]);
  },
  notFoundComponent: () => (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="text-center">
        <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
          Contact not found
        </h2>
        <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
          This contact doesn&apos;t exist or has been removed.
        </p>
        <Link to="/contacts" className="text-sm font-medium" style={{ color: "var(--accent)" }}>
          Back to contacts
        </Link>
      </div>
    </div>
  ),
});
