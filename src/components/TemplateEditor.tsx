import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Sequence, Template } from "@/lib/types";
import { saveTemplate } from "@/server/template";

const selectStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  color: "var(--text-secondary)",
};

const TemplatePreview = ({ body, subject }: { body: string; subject: string }) => (
  <div className="flex-1">
    <div
      className="text-xs font-semibold uppercase tracking-wider mb-2"
      style={{ color: "var(--text-dim)" }}
    >
      Preview
    </div>
    <div
      className="rounded-lg p-5"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-subtle)",
        minHeight: 400,
      }}
    >
      <div className="pb-3 mb-3" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
        <span className="text-xs" style={{ color: "var(--text-dim)" }}>
          Subject:{" "}
        </span>
        <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          {subject || "(no subject)"}
        </span>
      </div>

      <pre
        className="text-sm whitespace-pre-wrap"
        style={{
          color: "var(--text-secondary)",
          fontFamily: "var(--font-body)",
          lineHeight: 1.7,
        }}
      >
        {body || "(empty body)"}
      </pre>
    </div>
  </div>
);

export const TemplateEditor = ({
  sequences,
  templatesBySequence,
}: {
  sequences: Sequence[];
  templatesBySequence: Record<number, Template[]>;
}) => {
  const queryClient = useQueryClient();
  const [selectedSeqId, setSelectedSeqId] = useState<number>(sequences[0]?.id ?? 0);
  const templates = templatesBySequence[selectedSeqId] ?? [];
  const [selectedStep, setSelectedStep] = useState<number>(templates[0]?.step_number ?? 1);

  const template = templates.find((t) => t.step_number === selectedStep);

  const [subject, setSubject] = useState(template?.subject ?? "");
  const [body, setBody] = useState(template?.body_markdown ?? "");
  const [saved, setSaved] = useState(false);

  const mutation = useMutation({
    mutationFn: (data: { body: string; id: number; subject: string }) => saveTemplate({ data }),
    onSuccess: () => {
      setSaved(true);
      queryClient.invalidateQueries();
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const handleSeqChange = useCallback(
    (seqId: number) => {
      setSelectedSeqId(seqId);
      const newTemplates = templatesBySequence[seqId] ?? [];
      const step = newTemplates[0]?.step_number ?? 1;
      setSelectedStep(step);
      const tmpl = newTemplates.find((t) => t.step_number === step);
      setSubject(tmpl?.subject ?? "");
      setBody(tmpl?.body_markdown ?? "");
      setSaved(false);
    },
    [templatesBySequence],
  );

  const handleStepChange = useCallback(
    (step: number) => {
      setSelectedStep(step);
      const current = templatesBySequence[selectedSeqId] ?? [];
      const tmpl = current.find((t) => t.step_number === step);
      setSubject(tmpl?.subject ?? "");
      setBody(tmpl?.body_markdown ?? "");
      setSaved(false);
    },
    [templatesBySequence, selectedSeqId],
  );

  const handleSave = useCallback(() => {
    if (!template) {
      return;
    }
    setSaved(false);
    mutation.mutate({ body, id: template.id, subject });
  }, [template, subject, body, mutation]);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="flex-1 space-y-4">
        <div className="flex gap-3">
          <select
            value={selectedSeqId}
            onChange={(e) => handleSeqChange(Number(e.target.value))}
            className="rounded-md px-2 py-1.5 text-sm outline-none"
            style={selectStyle}
          >
            {sequences.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStep}
            onChange={(e) => handleStepChange(Number(e.target.value))}
            className="rounded-md px-2 py-1.5 text-sm outline-none"
            style={selectStyle}
          >
            {templates.length > 0 ? (
              templates.map((t) => (
                <option key={t.step_number} value={t.step_number}>
                  Step {t.step_number}
                </option>
              ))
            ) : (
              <option value={1}>Step 1</option>
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="template-subject"
            className="block mb-1 text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--text-dim)" }}
          >
            Subject
          </label>
          <input
            id="template-subject"
            type="text"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setSaved(false);
            }}
            className="w-full rounded-md px-3 py-2 text-sm outline-none"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        <div>
          <label
            htmlFor="template-body"
            className="block mb-1 text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--text-dim)" }}
          >
            Body (Markdown)
          </label>
          <textarea
            id="template-body"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setSaved(false);
            }}
            rows={16}
            className="w-full rounded-md px-3 py-2 text-sm outline-none resize-y"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
              fontFamily: "var(--font-mono)",
              lineHeight: 1.6,
            }}
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={mutation.isPending || !template}
            className="rounded-md px-4 py-2 text-sm font-medium transition-opacity"
            style={{
              background: "var(--accent)",
              color: "#fff",
              cursor: mutation.isPending || !template ? "not-allowed" : "pointer",
              opacity: mutation.isPending || !template ? 0.5 : 1,
            }}
          >
            {mutation.isPending ? "Saving..." : "Save"}
          </button>
          {saved && (
            <span className="text-sm font-medium" style={{ color: "var(--success)" }}>
              Saved
            </span>
          )}
          {!template && (
            <span className="text-sm" style={{ color: "var(--text-dim)" }}>
              No template exists for this step
            </span>
          )}
        </div>
      </div>

      <TemplatePreview body={body} subject={subject} />
    </div>
  );
};
