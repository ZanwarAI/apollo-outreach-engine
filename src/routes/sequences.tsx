import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  sequencesQueryOptions,
  contactsForSequenceQueryOptions,
  templatesForSequenceQueryOptions,
} from "@/lib/query-options";
import { SequenceTabs } from "@/components/SequenceTabs";
import type { Contact, Sequence, Template } from "@/lib/types";

const SequenceDataLoader = ({
  sequence,
  contactsBySequence,
  templatesBySequence,
}: {
  sequence: Sequence;
  contactsBySequence: Record<number, Contact[]>;
  templatesBySequence: Record<number, Template[]>;
}) => {
  const { data: contacts } = useQuery(contactsForSequenceQueryOptions(sequence.id));
  const { data: templates } = useQuery(templatesForSequenceQueryOptions(sequence.id));
  if (contacts) {
    contactsBySequence[sequence.id] = contacts;
  }
  if (templates) {
    templatesBySequence[sequence.id] = templates;
  }
  return null;
};

const SequencesPage = () => {
  const { data: sequences } = useQuery(sequencesQueryOptions);

  const contactsBySequence: Record<number, Contact[]> = {};
  const templatesBySequence: Record<number, Template[]> = {};

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Sequences</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          Outreach sequences and enrollments
        </p>
      </div>

      {sequences && (
        <>
          {sequences.map((seq) => (
            <SequenceDataLoader
              key={seq.id}
              sequence={seq}
              contactsBySequence={contactsBySequence}
              templatesBySequence={templatesBySequence}
            />
          ))}
          <SequenceTabs
            sequences={sequences}
            contactsBySequence={contactsBySequence}
            templatesBySequence={templatesBySequence}
          />
        </>
      )}
    </div>
  );
};

export const Route = createFileRoute("/sequences")({
  component: SequencesPage,
  loader: async ({ context: { queryClient } }) => {
    const sequences = await queryClient.ensureQueryData(sequencesQueryOptions);
    await Promise.all(
      sequences.flatMap((seq) => [
        queryClient.prefetchQuery(contactsForSequenceQueryOptions(seq.id)),
        queryClient.prefetchQuery(templatesForSequenceQueryOptions(seq.id)),
      ]),
    );
  },
});
