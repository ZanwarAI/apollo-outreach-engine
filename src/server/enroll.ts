import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "@/lib/db/connection";
import { bumpVersion } from "@/lib/db/schema";
import { getContactById } from "@/lib/db/queries";

const enrollInputSchema = z.object({
  contactId: z.number().int().positive(),
  sequenceKey: z.string().min(1),
});

export const enrollInSequence = createServerFn({ method: "POST" })
  .inputValidator(enrollInputSchema)
  .handler(({ data: { contactId, sequenceKey } }): { success: boolean; error?: string } => {
    const contact = getContactById(contactId);
    if (!contact) {
      return { error: "Contact not found", success: false };
    }

    if (contact.is_blocked) {
      return { error: "Contact is blocked", success: false };
    }

    if (contact.is_deny_list) {
      return { error: "Contact is on the deny list", success: false };
    }

    const db = getDb();

    const sequence = db
      .prepare("SELECT id, enrolled_count FROM sequences WHERE key = ?")
      .get(sequenceKey) as { id: number; enrolled_count: number } | undefined;

    if (!sequence) {
      return { error: `Sequence "${sequenceKey}" not found`, success: false };
    }

    if (contact.sequence_id === sequence.id) {
      return { success: true };
    }

    const txn = db.transaction(() => {
      if (contact.sequence_id !== null && contact.sequence_id !== undefined) {
        db.prepare(
          "UPDATE sequences SET enrolled_count = MAX(0, enrolled_count - 1) WHERE id = ?",
        ).run(contact.sequence_id);
      }

      db.prepare(
        "UPDATE contacts SET sequence_id = ?, updated_at = datetime('now') WHERE id = ?",
      ).run(sequence.id, contactId);

      db.prepare("UPDATE sequences SET enrolled_count = enrolled_count + 1 WHERE id = ?").run(
        sequence.id,
      );

      bumpVersion(db);
    });

    txn();

    return { success: true };
  });
