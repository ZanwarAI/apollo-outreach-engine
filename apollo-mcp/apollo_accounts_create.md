# apollo_accounts_create

**Description:**

> Use the Create an Account endpoint to add a new account to your team's Apollo account.
>
> In Apollo terminology, an account is a company that your team has explicitly added to your database.
>
> Apollo does not apply deduplication processes when you create a new account via the API. If your entry has the same name, domain, or other details as an existing account, Apollo will create a new account instead of updating the existing account.
>
> To update an existing account, use the Update an Account endpoint instead.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "name": { "type": "string", "description": "Account (company) name. e.g. 'Apollo'" },
    "domain": { "type": "string", "description": "e.g. 'apollo.io'" },
    "phone": { "type": "string", "description": "e.g. '555-303-1234'" },
    "raw_address": {
      "type": "string",
      "description": "e.g. '535 Mission St, Suite 1100, San Francisco, CA 94105'"
    }
  }
}
```
