# apollo_mixed_companies_search

**Description:**

> Use the Organization Search endpoint to find companies in the Apollo database. Several filters are available to help narrow your search.
>
> Using this endpoint will consume credits based on your account's pricing plan. Emphasize on this and ask for user confirmation before proceeding.
>
> To protect Apollo's performance for all users, this endpoint has a display limit of 50,000 records (100 records per page, up to 500 pages). Add more filters to narrow your search results as much as possible.

**Schema:**

```json
{
  "type": "object",
  "properties": {
    "organization_ids": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Apollo org IDs. e.g. ['5e66b6381e05b4008c8331b8']"
    },
    "q_organization_name": {
      "type": "string",
      "description": "Organization name to search for. e.g. 'Apollo'"
    },
    "q_organization_domains_list": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Domains. e.g. ['apollo.io', 'google.com']"
    },
    "q_organization_keyword_tags": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Keyword tags. e.g. ['SaaS', 'fintech']"
    },
    "organization_locations": {
      "type": "array",
      "items": { "type": "string" },
      "description": "HQ locations. e.g. ['San Francisco, CA', 'United States']"
    },
    "organization_not_locations": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Exclude these HQ locations. e.g. ['Ireland']"
    },
    "organization_num_employees_ranges": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Size buckets. e.g. ['1,10', '11,50', '51,200', '201,500', '501,1000']"
    },
    "currently_using_any_of_technology_uids": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Underscores replace spaces/periods. e.g. ['salesforce', 'google_analytics', 'wordpress_org']"
    },
    "revenue_range": {
      "type": "object",
      "properties": { "min": { "type": "integer" }, "max": { "type": "integer" } },
      "description": "No symbols/commas. e.g. 300000..50000000"
    },
    "latest_funding_amount_range": {
      "type": "object",
      "properties": { "min": { "type": "integer" }, "max": { "type": "integer" } },
      "description": "Most recent round amount."
    },
    "latest_funding_date_range": {
      "type": "object",
      "properties": {
        "min": { "type": "string", "format": "date" },
        "max": { "type": "string", "format": "date" }
      },
      "description": "Most recent round date (YYYY-MM-DD)."
    },
    "total_funding_range": {
      "type": "object",
      "properties": { "min": { "type": "integer" }, "max": { "type": "integer" } },
      "description": "All rounds combined."
    },
    "q_organization_job_titles": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Titles in active job postings. e.g. ['sales manager', 'research analyst']"
    },
    "organization_job_locations": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Locations of jobs being recruited. e.g. ['atlanta', 'japan']"
    },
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
    "page": { "type": "integer", "description": "Page number. Default 1." },
    "per_page": { "type": "integer", "description": "Max 100. Default 10." }
  }
}
```
