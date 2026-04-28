import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { sequencesQueryOptions, templatesForSequenceQueryOptions } from "@/lib/query-options";
import { TemplateEditor } from "@/components/TemplateEditor";
import type { Sequence, Template } from "@/lib/types";

const TemplateDataLoader = ({
  sequence,
  templatesBySequence,
}: {
  sequence: Sequence;
  templatesBySequence: Record<number, Template[]>;
}) => {
  const { data: templates } = useQuery(templatesForSequenceQueryOptions(sequence.id));
  if (templates) {
    templatesBySequence[sequence.id] = templates;
  }
  return null;
};

const TemplatesPage = () => {
  const { data: sequences } = useQuery(sequencesQueryOptions);

  const templatesBySequence: Record<number, Template[]> = {};

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Templates</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          Email templates by sequence and step
        </p>
      </div>

      {sequences && sequences.length > 0 && (
        <>
          {sequences.map((seq) => (
            <TemplateDataLoader
              key={seq.id}
              sequence={seq}
              templatesBySequence={templatesBySequence}
            />
          ))}
          <TemplateEditor sequences={sequences} templatesBySequence={templatesBySequence} />
        </>
      )}
    </div>
  );
};

export const Route = createFileRoute("/templates")({
  component: TemplatesPage,
  loader: async ({ context: { queryClient } }) => {
    const sequences = await queryClient.ensureQueryData(sequencesQueryOptions);
    await Promise.all(
      sequences.map((seq) => queryClient.prefetchQuery(templatesForSequenceQueryOptions(seq.id))),
    );
  },
});
