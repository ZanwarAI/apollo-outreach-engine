# apollo_organizations_enrich

**Description:**

> Use the Organization Enrichment endpoint to enrich data for 1 company.
>
> Using this endpoint will consume credits based on your account's pricing plan. Emphasize on this and ask for user confirmation before proceeding.
>
> Enriched data potentially includes industry information, revenue, employee counts, funding round details, and corporate phone numbers and locations.

**Schema:**

```json
{
  "type": "object",
  "required": ["domain"],
  "properties": {
    "domain": { "type": "string", "description": "Domain of the org to enrich. e.g. 'apollo.io'" }
  }
}
```
