# apollo_emailer_campaigns_add_contact_ids

**Description:**

> Use the Add Contacts to a Sequence endpoint to add contacts to existing sequences in your team's Apollo account.
>
> **This action sends real emails from a real person's mailbox and is irreversible once emails are dispatched.**
>
> Before calling this endpoint, follow these steps in order:
>
> 1. Call the Search for Sequences endpoint to find the target sequence by name. If multiple sequences match, present all matches to the user and ask them to confirm which sequence they intend. Do not assume.
> 2. Call the Get a List of Email Accounts endpoint to retrieve valid sender email account IDs. Never guess or fabricate a `send_email_from_email_account_id` — always use an ID returned by Get a List of Email Accounts. If the user's request is ambiguous (e.g., "Sarah's account" matches multiple email accounts), list all matching options and ask the user to choose.
> 3. Present the user with a confirmation summary that includes: the sender email address, the sequence name, the number of contacts to be added, and the enrollment status (active or paused). Wait for the user to explicitly confirm before proceeding. Do not enroll contacts without explicit user approval, even if the user says "just do it" — always show the summary first.
> 4. Only after the user explicitly confirms, call this endpoint to enroll the contacts.
>
> In Apollo terminology, a contact is a person that your team has explicitly added to your database. Only contacts can be added to sequences. To enrich a person's data, call the People Enrichment endpoint. Then, to add the person as a contact in your database, call the Create a Contact endpoint.

**Schema:**

```json
{
  "type": "object",
  "required": ["id", "emailer_campaign_id", "send_email_from_email_account_id"],
  "properties": {
    "id": { "type": "string", "description": "Apollo sequence ID from emailer_campaigns_search." },
    "emailer_campaign_id": { "type": "string", "description": "Same as `id`." },
    "contact_ids": {
      "type": "array",
      "items": { "type": "string" },
      "description": "From contacts_search. Either this OR label_names."
    },
    "label_names": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Alternative to contact_ids — enrolls all contacts with these labels."
    },
    "send_email_from_email_account_id": {
      "type": "string",
      "description": "From email_accounts_index."
    },
    "send_email_from_email_address": {
      "type": "string",
      "description": "Optional specific address within the email account."
    },
    "status": { "type": "string", "enum": ["active", "paused"] },
    "auto_unpause_at": {
      "type": "string",
      "description": "ISO 8601. Requires status=paused. Enables scheduled enrollment."
    },
    "add_if_in_queue": { "type": "boolean", "default": false },
    "contact_verification_skipped": { "type": "boolean", "default": false },
    "contacts_without_ownership_permission": { "type": "boolean", "default": false },
    "sequence_active_in_other_campaigns": { "type": "boolean", "default": false },
    "sequence_finished_in_other_campaigns": { "type": "boolean", "default": false },
    "sequence_job_change": { "type": "boolean", "default": false },
    "sequence_no_email": { "type": "boolean", "default": false },
    "sequence_same_company_in_same_campaign": { "type": "boolean", "default": false },
    "sequence_unverified_email": { "type": "boolean", "default": false }
  }
}
```
