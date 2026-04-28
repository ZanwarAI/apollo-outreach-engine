# apollo_analytics_sync_report

**Description:**

> Query Apollo's sales analytics data with flexible filtering, grouping, and aggregation.
>
> Supports metrics across emails, calls, meetings, tasks, opportunities, and conversation intelligence.
>
> Break down by 55+ dimensions including time, user, contact stage, account details, and more.

**Schema (abridged — full enums inline):**

```json
{
  "type": "object",
  "required": ["metrics"],
  "properties": {
    "metrics": {
      "type": "array",
      "minItems": 1,
      "description": "1–15 metrics. Categories: Email, Phone Calls, Meetings, Tasks, Contacts/Accounts, Opportunities, Sequences, Conversation Intelligence, LinkedIn. Key distinctions — phone: num_phone_calls_completed (all attempts) vs num_phone_calls_connect (recipient answered). Meetings: num_all_meetings_scheduled (includes cancelled) vs num_meetings_held (actually occurred). Tasks: overdue_tasks vs unfinished_overdue_tasks.",
      "items": {
        "enum": [
          "num_emails_sent",
          "num_emails_delivered",
          "num_emails_opened",
          "num_emails_clicked",
          "num_emails_replied",
          "num_emails_bounced",
          "num_emails_unsubscribed",
          "percent_emails_replied",
          "num_contacts_emailed",
          "num_contacts_opened",
          "num_contacts_replied",
          "num_phone_calls",
          "num_phone_calls_completed",
          "num_phone_calls_connect",
          "num_phone_calls_connect_positive",
          "num_phone_calls_connect_negative",
          "num_phone_calls_connect_neutral",
          "percent_phone_calls_connect",
          "avg_phone_call_duration",
          "num_contacts_called",
          "num_all_meetings_scheduled",
          "num_meetings_held",
          "num_all_meetings_rescheduled",
          "num_calendar_events_scheduled",
          "num_calendar_events_cancelled",
          "num_all_meetings_scheduled_via_email",
          "num_all_meetings_scheduled_via_call",
          "num_tasks",
          "num_tasks_completed",
          "num_tasks_scheduled",
          "num_tasks_completed_on_time",
          "percent_tasks_completed",
          "percent_tasks_completed_on_time",
          "overdue_tasks",
          "unfinished_overdue_tasks",
          "percent_unfinished_overdue_tasks",
          "num_contacts",
          "num_accounts",
          "num_contacts_touched",
          "num_accounts_touched",
          "num_net_new_people",
          "num_net_new_companies",
          "num_contacts_with_job_change",
          "num_opportunities",
          "num_won",
          "num_closed",
          "deal_amount",
          "won_amount",
          "pipeline_amount",
          "revenue_amount",
          "avg_deal_amount",
          "avg_won_amount",
          "percent_win_rate",
          "avg_salescycle_days",
          "num_contacts_added_to_sequence",
          "num_contacts_remove_from_sequence",
          "num_conversations_recorded",
          "num_conversations_listened",
          "avg_conversation_duration",
          "total_conversation_duration",
          "avg_talk_ratio",
          "avg_question_rate",
          "avg_longest_monologue",
          "speaker_switches",
          "num_linkedin_tasks_scheduled",
          "num_linkedin_tasks_completed",
          "num_linkedin_tasks_skipped",
          "percent_linkedin_tasks_completed"
        ]
      }
    },
    "date_range": {
      "type": "object",
      "description": "Preset modality OR range_start + range_end — not both.",
      "properties": {
        "modality": {
          "type": "string",
          "enum": [
            "today",
            "yesterday",
            "current_week",
            "current_month",
            "current_quarter",
            "current_year",
            "last_7_days",
            "last_2_weeks",
            "last_30_days",
            "last_3_months",
            "last_6_months",
            "last_12_months",
            "last_4_quarters",
            "last_2_years",
            "previous_week",
            "previous_month",
            "previous_quarter",
            "previous_year",
            "all_time"
          ]
        },
        "range_start": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}$" },
        "range_end": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}$" }
      }
    },
    "filters": {
      "type": "object",
      "description": "AND'ed. user_ids accepts 'current' for self.",
      "properties": {
        "user_ids": {
          "type": "array",
          "items": { "type": "string" },
          "description": "['current'] OR Apollo user IDs."
        },
        "team_ids": {
          "type": "array",
          "items": { "type": "string" },
          "description": "Advanced — rarely needed."
        },
        "emailer_campaign_ids": {
          "type": "array",
          "items": { "type": "string" },
          "description": "Call emailer_campaigns_search first to map name → ID."
        }
      }
    },
    "group_by": {
      "type": "array",
      "maxItems": 1,
      "description": "Primary breakdown. Time series: smart_datetime_*. User: smart_user_id.",
      "items": {
        "enum": [
          "smart_datetime_hour",
          "smart_datetime_day",
          "smart_datetime_week",
          "smart_datetime_month",
          "smart_datetime_year",
          "smart_datetime_hour_of_day",
          "smart_datetime_day_of_week",
          "smart_datetime_month_of_year",
          "smart_user_id",
          "smart_subteam_id",
          "account_id",
          "account_owner_id",
          "account_stage_id",
          "account_label_ids",
          "organization_num_current_employees",
          "organization_industries",
          "organization_hq_location_country",
          "organization_hq_location_state",
          "organization_hq_location_city",
          "organization_latest_funding_stage_cd",
          "organization_current_technologies",
          "contact_id",
          "contact_owner_id",
          "contact_stage_id",
          "contact_label_ids",
          "persona",
          "person_title_unanalyzed",
          "person_seniority",
          "person_location_country",
          "person_location_state",
          "person_location_city",
          "emailer_campaign_id",
          "emailer_template_id",
          "emailer_message_type",
          "emailer_step_id",
          "emailer_touch_id",
          "send_from_domain",
          "send_from_email",
          "email_account_id",
          "phone_call_outcome_id",
          "phone_call_purpose_id",
          "phone_call_sentiment",
          "opportunity_id",
          "opportunity_owner_id",
          "opportunity_stage_id",
          "forecast_category",
          "lead_source",
          "opportunity_deal_source",
          "opportunity_pipeline_id",
          "task_type",
          "task_status",
          "conversation_state",
          "conversation_type",
          "tracker_names_unanalyzed",
          "calendar_event_setting_type"
        ]
      }
    },
    "pivot_group_by": {
      "type": "array",
      "maxItems": 1,
      "description": "Second dimension for cross-tab. Requires group_by. Low-cardinality only. Same enum as group_by."
    },
    "sort": {
      "type": "object",
      "required": ["metric"],
      "properties": {
        "metric": { "type": "string", "description": "Must be in the `metrics` array." },
        "asc": { "type": "boolean", "default": false }
      }
    }
  }
}
```

**Example invocations (from the tool):**

```json
{ "date_range": { "modality": "last_30_days" }, "filters": { "user_ids": ["current"] }, "metrics": ["num_emails_sent", "num_emails_replied", "percent_emails_replied"] }
{ "date_range": { "modality": "current_month" }, "group_by": ["phone_call_outcome_id"], "metrics": ["num_phone_calls", "num_phone_calls_connect"] }
{ "date_range": { "modality": "current_year" }, "group_by": ["smart_datetime_month"], "metrics": ["num_emails_sent", "percent_emails_replied"] }
{ "date_range": { "modality": "last_30_days" }, "group_by": ["contact_stage_id"], "metrics": ["num_emails_sent", "num_emails_replied"], "pivot_group_by": ["emailer_message_type"] }
{ "date_range": { "modality": "current_month" }, "group_by": ["smart_user_id"], "metrics": ["num_emails_sent", "percent_emails_replied"], "sort": { "asc": false, "metric": "num_emails_sent" } }
{ "date_range": { "range_end": "2024-03-31", "range_start": "2024-01-01" }, "filters": { "user_ids": ["current"] }, "metrics": ["num_emails_sent", "num_phone_calls"] }
```
