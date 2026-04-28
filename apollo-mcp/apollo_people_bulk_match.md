# apollo_people_bulk_match

**Description:**

> Use the Bulk People Enrichment endpoint to enrich data for up to 10 people with a single API call.
>
> Using this endpoint will consume credits based on your account's pricing plan. Emphasize on this and ask for user confirmation before proceeding.
>
> For each person, provide identifying details such as first name, last name, email, organization name, domain, or LinkedIn URL.
>
> By default, this endpoint does not return personal emails or phone numbers. Use the `reveal_personal_emails` parameter to retrieve emails.

**Schema:**

```json
{
  "type": "object",
  "required": ["details"],
  "properties": {
    "reveal_personal_emails": { "type": "boolean", "default": false },
    "details": {
      "type": "array",
      "description": "Max 10 people per request.",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "Optional request-local ID used to match results back."
          },
          "name": { "type": "string", "description": "Alternative to first_name + last_name." },
          "first_name": { "type": "string" },
          "last_name": { "type": "string" },
          "email": { "type": "string" },
          "hashed_email": { "type": "string" },
          "linkedin_url": { "type": "string" },
          "organization_name": { "type": "string" },
          "domain": { "type": "string" }
        }
      }
    }
  }
}
```
