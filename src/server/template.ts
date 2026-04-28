import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { updateTemplate } from "@/lib/db/queries";

const templateInputSchema = z.object({
  body: z.string(),
  id: z.number().int().positive(),
  subject: z.string().min(1),
});

export const saveTemplate = createServerFn({ method: "POST" })
  .inputValidator(templateInputSchema)
  .handler(({ data: { id, subject, body } }) => {
    updateTemplate(id, subject, body);
    return { success: true };
  });
