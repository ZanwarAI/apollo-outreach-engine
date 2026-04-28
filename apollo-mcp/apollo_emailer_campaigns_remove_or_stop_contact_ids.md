# apollo_emailer_campaigns_remove_or_stop_contact_ids

**Description:**

> Use the Remove or Stop Contacts from one or more existing sequences in your Apollo Account.

**Schema:**

```json
{
  "type": "object",
  "required": ["contact_ids", "emailer_campaign_ids", "mode"],
  "properties": {
    "contact_ids": { "type": "array", "items": { "type": "string" } },
    "emailer_campaign_ids": { "type": "array", "items": { "type": "string" } },
    "mode": { "type": "string", "enum": ["remove", "stop"], "default": "remove" },
    "stop_reason": {
      "type": "string",
      "description": "Only used when mode=stop. e.g. 'Contact requested removal'"
    }
  }
}
```
