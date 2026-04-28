import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  getKpis,
  getListProgress,
  getAllContacts,
  getContactById,
  getContactLabels,
  getAllLists,
  getAllCompanies,
  getAllSequences,
  getContactsForSequence,
  getTemplatesForSequence,
  getAuditViolations,
  getBulletsForContact,
  getBlockedCompanies,
  getDenyListContacts,
  getVersion,
} from "@/lib/db/queries";
import { env } from "@/lib/env";

const idSchema = z.number().int().positive();

export const fetchKpis = createServerFn({ method: "GET" }).handler(() => getKpis());

export const fetchListProgress = createServerFn({ method: "GET" }).handler(() => getListProgress());

export const fetchAllContacts = createServerFn({ method: "GET" }).handler(() => getAllContacts());

export const fetchContactById = createServerFn({ method: "GET" })
  .inputValidator(idSchema)
  .handler(({ data }) => getContactById(data));

export const fetchContactLabels = createServerFn({ method: "GET" })
  .inputValidator(idSchema)
  .handler(({ data }) => getContactLabels(data));

export const fetchAllLists = createServerFn({ method: "GET" }).handler(() => getAllLists());

export const fetchAllCompanies = createServerFn({ method: "GET" }).handler(() => getAllCompanies());

export const fetchAllSequences = createServerFn({ method: "GET" }).handler(() => getAllSequences());

export const fetchContactsForSequence = createServerFn({ method: "GET" })
  .inputValidator(idSchema)
  .handler(({ data }) => getContactsForSequence(data));

export const fetchTemplatesForSequence = createServerFn({ method: "GET" })
  .inputValidator(idSchema)
  .handler(({ data }) => getTemplatesForSequence(data));

export const fetchAuditViolations = createServerFn({ method: "GET" }).handler(() =>
  getAuditViolations(),
);

export const fetchBulletsForContact = createServerFn({ method: "GET" })
  .inputValidator(idSchema)
  .handler(({ data }) => getBulletsForContact(data));

export const fetchBlockedCompanies = createServerFn({ method: "GET" }).handler(() =>
  getBlockedCompanies(),
);

export const fetchDenyListContacts = createServerFn({ method: "GET" }).handler(() =>
  getDenyListContacts(),
);

export const fetchVersion = createServerFn({ method: "GET" }).handler(() => getVersion());

export const fetchSettingsEnv = createServerFn({ method: "GET" }).handler(() => {
  const seconds = Math.round(env.SYNC_INTERVAL_MS / 1000);
  const syncDisplay =
    seconds >= 60
      ? `Every ${Math.round(seconds / 60)} minute${Math.round(seconds / 60) === 1 ? "" : "s"}`
      : `Every ${seconds} second${seconds === 1 ? "" : "s"}`;

  return { syncDisplay };
});
