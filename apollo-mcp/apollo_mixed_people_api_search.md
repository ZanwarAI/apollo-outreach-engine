# apollo_mixed_people_api_search

**Description:**

> Use the People API Search endpoint to find people in the Apollo database. Several filters are available to help narrow your search.
>
> This endpoint is primarily designed for prospecting net new people.
>
> This endpoint does not return email addresses or phone numbers. Use the People Enrichment or Bulk People Enrichment endpoints to enrich data.
>
> To protect Apollo's performance for all users, this endpoint has a display limit of 50,000 records (100 records per page, up to 500 pages). Add more filters to narrow your search results as much as possible.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "q_keywords": {
      "type": "string",
      "description": "Name/title/employer/email. e.g. 'tim zheng senior research analyst microsoft'"
    },
    "person_titles": {
      "type": "array",
      "items": { "type": "string" },
      "description": "e.g. ['sales director', 'account executive']"
    },
    "include_similar_titles": {
      "type": "boolean",
      "description": "Default true. Set false for strict title match."
    },
    "person_seniorities": {
      "type": "array",
      "items": { "type": "string" },
      "description": "e.g. ['senior', 'manager', 'director', 'vp', 'c_suite']"
    },
    "person_locations": {
      "type": "array",
      "items": { "type": "string" },
      "description": "e.g. ['San Francisco, CA', 'United States']"
    },
    "contact_email_status": {
      "type": "array",
      "items": { "type": "string" },
      "description": "e.g. ['verified', 'likely to engage', 'unverified', 'unavailable']"
    },
    "organization_ids": { "type": "array", "items": { "type": "string" } },
    "q_organization_domains_list": { "type": "array", "items": { "type": "string" } },
    "q_organization_keyword_tags": { "type": "array", "items": { "type": "string" } },
    "organization_locations": { "type": "array", "items": { "type": "string" } },
    "organization_num_employees_ranges": { "type": "array", "items": { "type": "string" } },
    "currently_using_any_of_technology_uids": { "type": "array", "items": { "type": "string" } },
    "currently_using_all_of_technology_uids": { "type": "array", "items": { "type": "string" } },
    "currently_not_using_any_of_technology_uids": {
      "type": "array",
      "items": { "type": "string" }
    },
    "q_organization_job_titles": { "type": "array", "items": { "type": "string" } },
    "organization_job_locations": { "type": "array", "items": { "type": "string" } },
    "organization_num_jobs_range": {
      "type": "object",
      "properties": { "min": { "type": "integer" }, "max": { "type": "integer" } }
    },
    "organization_job_posted_at_range": {
      "type": "object",
      "properties": {
        "min": { "type": "string", "format": "date" },
        "max": { "type": "string", "format": "date" }
      }
    },
    "revenue_range": {
      "type": "object",
      "properties": { "min": { "type": "integer" }, "max": { "type": "integer" } }
    },
    "page": { "type": "integer" },
    "per_page": { "type": "integer", "description": "Max 100. Default 10." }
  }
}
```
