# apollo_emailer_campaigns_search

**Description:**

> Use the Search for Sequences endpoint to search for the sequences that have been created for your team's Apollo account.
>
> This endpoint should be called before adding contacts to a sequence to retrieve the correct sequence ID.
>
> If multiple sequences match the search query, you must present all matching sequences to the user and ask them to confirm which one they intend before proceeding. Do not assume or pick one on their behalf.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "q_name": {
      "type": "string",
      "description": "Matches partial sequence name, not other fields. e.g. 'marketing conference attendees'"
    },
    "page": { "type": "string" },
    "per_page": { "type": "string" }
  }
}
```
