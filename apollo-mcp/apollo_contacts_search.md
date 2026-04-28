# apollo_contacts_search

**Description:**

> Use the Search for Contacts endpoint to search for the contacts that have been added to your team's Apollo account.
>
> In Apollo terminology, a contact is a person that your team has explicitly added to your database. A contact will have their data enriched in some way, such as accessing an email address or a phone number.
>
> This endpoint only returns contacts in the search results. To search for people in the Apollo database, call the People API Search endpoint.
>
> To protect Apollo's performance for all users, this endpoint has a display limit of 50,000 records (100 records per page, up to 500 pages). Add more filters to narrow your search results as much as possible. This limitation does not restrict your access to Apollo's database; you just need to access the data in batches.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "q_keywords": {
      "type": "string",
      "description": "Names, titles, employers, emails. e.g. 'tim zheng senior research analyst microsoft'"
    },
    "sort_by_field": {
      "type": "string",
      "description": "One of: contact_last_activity_date, contact_email_last_opened_at, contact_email_last_clicked_at, contact_created_at, contact_updated_at."
    },
    "sort_ascending": { "type": "boolean", "default": false },
    "page": { "type": "integer" },
    "per_page": { "type": "integer" }
  }
}
```
