# apollo_organizations_job_postings

**Description:**

> Use the Organization Job Postings endpoint to retrieve the current job postings for a company.
>
> Using this endpoint will consume credits based on your account's pricing plan. Emphasize on this and ask for user confirmation before proceeding.
>
> This can help you identify companies that are growing headcount in areas that are strategically important for you.
>
> To protect Apollo's performance for all users, this endpoint has a display limit of 10,000 records.

**Schema:**

```json
{
  "type": "object",
  "required": ["id"],
  "properties": {
    "id": { "type": "string", "description": "Apollo org ID from Organization Search." },
    "page": { "type": "integer", "default": 1 },
    "per_page": { "type": "integer", "description": "Default and max 10000." }
  }
}
```
