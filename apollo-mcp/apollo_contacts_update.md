# apollo_contacts_update

**Description:**

> Update an existing contact in your team's Apollo account.
>
> In Apollo terminology, a contact is a person that your team has explicitly added to your database. A contact will have their data enriched in some way, such as accessing an email address or a phone number.
>
> To create a new contact, use the Create a Contact endpoint instead.

**Schema:**

```json
{
  "type": "object",
  "required": ["id"],
  "properties": {
    "id": { "type": "string", "description": "Apollo contact ID from contacts_search." },
    "first_name": { "type": "string" },
    "last_name": { "type": "string" },
    "email": { "type": "string" },
    "title": { "type": "string" },
    "organization_name": { "type": "string" },
    "website_url": { "type": "string" },
    "account_id": { "type": "string" },
    "label_names": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Replaces existing lists."
    },
    "present_raw_address": { "type": "string" },
    "direct_phone": { "type": "string" },
    "corporate_phone": { "type": "string" },
    "mobile_phone": { "type": "string" },
    "home_phone": { "type": "string" },
    "other_phone": { "type": "string" }
  }
}
```
