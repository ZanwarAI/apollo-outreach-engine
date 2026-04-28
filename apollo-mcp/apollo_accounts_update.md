# apollo_accounts_update

**Description:**

> Use the Update an Account endpoint to update existing accounts in your team's Apollo account.
>
> In Apollo terminology, an account is a company that your team has explicitly added to your database.
>
> To create a new account, use the Create an Account endpoint instead.

**Schema:**

```json
{
  "type": "object",
  "required": ["id"],
  "properties": {
    "id": { "type": "string", "description": "Apollo account ID. e.g. '63f53afe4ceeca00016bdd2f'" },
    "name": { "type": "string" },
    "domain": { "type": "string" },
    "phone": { "type": "string" },
    "raw_address": { "type": "string" }
  }
}
```
