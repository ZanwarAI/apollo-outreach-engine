import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "@/lib/db/connection";
import { bumpVersion } from "@/lib/db/schema";
import { getContactById } from "@/lib/db/queries";
import { enrichPerson } from "@/lib/apollo/client";

export const enrichContact = createServerFn({ method: "POST" })
  .inputValidator(z.number().int().positive())
  .handler(
    async ({ data: contactId }): Promise<{ success: boolean; email?: string; error?: string }> => {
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

      if (!contact.apollo_person_id) {
        return {
          error: "Contact has no Apollo person ID for enrichment",
          success: false,
        };
      }

      try {
        const result = await enrichPerson({ id: contact.apollo_person_id });

        if (!result.person) {
          return { error: "No enrichment data returned", success: false };
        }

        const db = getDb();
        db.prepare(
          `UPDATE contacts
         SET email = ?,
             email_status = ?,
             enriched_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ?`,
        ).run(result.person.email, result.person.email_status, contactId);

        bumpVersion(db);

        return {
          email: result.person.email ?? undefined,
          success: true,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown enrichment error";
        return { error: message, success: false };
      }
    },
  );
