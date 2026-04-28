# apollo_organizations_bulk_enrich

**Description:**

> Use the Bulk Organization Enrichment endpoint to enrich data for up to 10 companies with a single API call.
>
> Using this endpoint will consume credits based on your account's pricing plan. Emphasize on this and ask for user confirmation before proceeding.
>
> Provide a list of domains to enrich. Enriched data potentially includes industry information, revenue, employee counts, funding round details, and corporate phone numbers and locations.

**Schema:**

```json
{
  "type": "object",
  "required": ["domains"],
  "properties": {
    "domains": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Max 10 domains per request. e.g. ['apollo.io', 'google.com']"
    }
  }
}
```
