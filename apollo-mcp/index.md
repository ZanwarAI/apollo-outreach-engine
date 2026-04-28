# Apollo MCP Tool Reference

18 tools exposed by the **`claude.ai Apollo.io`** MCP server. Each tool has its own file containing:

- **Description** — the prompt the agent sees when deciding whether to call the tool.
- **Schema** — the JSON parameter contract.

**Auth:** OAuth 2.0. Metadata at `https://mcp.apollo.io/.well-known/oauth-authorization-server`.

## Index

### Search / discovery (prospecting)

- [apollo_mixed_companies_search](./apollo_mixed_companies_search.md)
- [apollo_mixed_people_api_search](./apollo_mixed_people_api_search.md)

### Enrichment (consumes credits)

- [apollo_organizations_enrich](./apollo_organizations_enrich.md)
- [apollo_organizations_bulk_enrich](./apollo_organizations_bulk_enrich.md)
- [apollo_people_match](./apollo_people_match.md)
- [apollo_people_bulk_match](./apollo_people_bulk_match.md)

### Intelligence (consumes credits)

- [apollo_organizations_job_postings](./apollo_organizations_job_postings.md)

### CRM — accounts

- [apollo_accounts_create](./apollo_accounts_create.md)
- [apollo_accounts_update](./apollo_accounts_update.md)

### CRM — contacts

- [apollo_contacts_create](./apollo_contacts_create.md)
- [apollo_contacts_search](./apollo_contacts_search.md)
- [apollo_contacts_update](./apollo_contacts_update.md)

### Sequences (outreach)

- [apollo_emailer_campaigns_search](./apollo_emailer_campaigns_search.md)
- [apollo_email_accounts_index](./apollo_email_accounts_index.md)
- [apollo_emailer_campaigns_add_contact_ids](./apollo_emailer_campaigns_add_contact_ids.md)
- [apollo_emailer_campaigns_remove_or_stop_contact_ids](./apollo_emailer_campaigns_remove_or_stop_contact_ids.md)

### Analytics

- [apollo_analytics_sync_report](./apollo_analytics_sync_report.md)

### Profile

- [apollo_users_api_profile](./apollo_users_api_profile.md)
