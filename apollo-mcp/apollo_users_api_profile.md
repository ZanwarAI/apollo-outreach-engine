# apollo_users_api_profile

**Description:**

> Use the Profile endpoint to get the user's profile information (name, email, title, id).
>
> Set `include_credit_usage` to true to include credit usage information in the response. Credit Usage includes information like remaining credits, credits used, etc.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "include_credit_usage": { "type": "boolean", "default": false }
  }
}
```
