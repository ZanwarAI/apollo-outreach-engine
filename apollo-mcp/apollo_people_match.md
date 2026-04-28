# apollo_people_match

**Description:**

> Use the People Enrichment endpoint to enrich data for 1 person.
>
> Using this endpoint will consume credits based on your account's pricing plan. Emphasize on this and ask for user confirmation before proceeding.
>
> Apollo relies on the information you pass via the endpoint's parameters to identify the correct person to enrich. If you provide more information about a person, Apollo is more likely to find a match within its database.
>
> By default, this endpoint does not return personal emails or phone numbers. Use the `reveal_personal_emails` parameter to retrieve personal emails.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "id": { "type": "string", "description": "Apollo person_id from People Search." },
    "name": { "type": "string", "description": "Alternative to first_name + last_name." },
    "first_name": { "type": "string" },
    "last_name": { "type": "string" },
    "email": { "type": "string" },
    "hashed_email": {
      "type": "string",
      "description": "MD5 or SHA-256 hashed email if plain-text not desired."
    },
    "linkedin_url": { "type": "string" },
    "organization_name": { "type": "string" },
    "domain": { "type": "string" },
    "reveal_personal_emails": { "type": "boolean", "default": false }
  }
}
```
