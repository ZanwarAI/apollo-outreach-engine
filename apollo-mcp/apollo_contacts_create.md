# apollo_contacts_create

**Description:**

> Create a new contact in Apollo.
>
> By default, Apollo does not apply deduplication. If an entry has the same name, email, or other details as an existing contact, a new contact is created. Set `run_dedupe` to true to prevent duplicates.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "first_name": { "type": "string" },
    "last_name": { "type": "string" },
    "email": { "type": "string" },
    "title": { "type": "string", "description": "e.g. 'senior research analyst'" },
    "organization_name": { "type": "string" },
    "website_url": { "type": "string", "description": "Corporate site." },
    "account_id": { "type": "string", "description": "Apollo account ID." },
    "label_names": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Lists this contact belongs to."
    },
    "present_raw_address": { "type": "string", "description": "e.g. 'Atlanta, United States'" },
    "direct_phone": { "type": "string" },
    "corporate_phone": { "type": "string" },
    "mobile_phone": { "type": "string" },
    "home_phone": { "type": "string" },
    "other_phone": { "type": "string" },
    "run_dedupe": { "type": "boolean", "default": false }
  }
}
```
