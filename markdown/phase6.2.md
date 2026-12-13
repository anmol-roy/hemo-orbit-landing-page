# HEMO ORBIT – PHASE 6: COMPLETE PLATFORM INTEGRATION AND SMART AUTOMATION

Continue development of the existing Hemo Orbit application.

IMPORTANT:
Do not redesign the landing page, authentication pages, onboarding, member dashboard or administrator dashboard.

The existing project contains:
- Landing page.
- Member authentication.
- Member onboarding.
- Member dashboard.
- Administrator dashboard.
- PostgreSQL database integration.

Now implement complete platform-wide integration.

The objective is to make all existing modules communicate through a consistent backend and database.

## 1. INSPECT EXISTING PROJECT

Before making changes:

- Inspect the existing codebase.
- Inspect database schema.
- Inspect authentication and authorization.
- Inspect existing API routes.
- Inspect member dashboard functionality.
- Inspect administrator functionality.
- Identify incomplete workflows.

Reuse existing implementations.

Do not create duplicate database tables or competing API services.

## 2. SMART DONOR MATCHING ENGINE

Implement a donor discovery and matching service.

When a recipient creates a blood request:

1. Read the request details.
2. Find donor profiles matching the requested blood group as an initial search criterion.
3. Check donor availability.
4. Check donor discovery preferences.
5. Match by city and location.
6. Support optional geographical distance filtering.
7. Exclude suspended or hidden profiles.
8. Return potential donor matches.

Requirements:

- Do not expose private donor contact information.
- Do not automatically confirm medical compatibility.
- Do not assume donors are medically eligible.
- Do not send duplicate notifications.
- Make matching results update when donor availability changes.

Use configurable matching logic.

## 3. REQUEST RESPONSE WORKFLOW

Connect recipient requests and donor responses.

Implement:

- Create request.
- Find potential donors.
- Notify matching donors.
- Receive donor responses.
- Accept request.
- Decline request.
- View responses.
- Track donor coordination.
- Confirm request fulfilment.
- Cancel request.

Prevent duplicate donor responses.

Validate ownership on every action.

A donor must only respond to requests they are authorized to view.

A donor accepting a request must not automatically mark it fulfilled.

## 4. NOTIFICATION ENGINE

Implement a centralized notification service.

Trigger notifications for:

- New matching blood requests.
- Donor responses.
- Request status updates.
- Emergency request updates.
- Donation confirmation.
- Account updates.
- Support ticket updates.

Support:
- In-app notifications.
- Read/unread status.
- Notification preferences.
- Notification history.
- Email integration if an email service is already configured.

Avoid sending duplicate notifications.

Use reliable background processing or a suitable queued workflow if supported by the existing infrastructure.

Do not expose API secrets.

## 5. EMERGENCY AUTOMATION

Implement emergency request prioritization.

Urgency levels:
- Normal.
- Urgent.
- Critical.

Requirements:

- Clearly identify critical requests.
- Sort requests by urgency and creation time.
- Run donor matching.
- Notify matching donors according to consent and preferences.
- Track responses.
- Display alerts in the admin dashboard.
- Allow administrators to review and escalate unresolved requests.

Do not guarantee donor availability or blood supply.

## 6. LOCATION-BASED SEARCH

Improve donor search using:

- Country.
- State.
- City.
- PIN code.
- Optional geographical coordinates.
- Optional distance radius.

Implement location filters using existing profile information.

Do not expose exact donor home addresses.

Use privacy-conscious location display.

## 7. MEMBER DASHBOARD INTEGRATION

Connect every member dashboard module to real persisted data.

Overview:
- My Requests.
- Potential Donor Matches.
- Donation History.
- Notifications.

Find Blood:
- Real donor search.
- Search filters.
- Pagination.
- Privacy rules.

Request Blood:
- Real request creation.
- Validation.
- Success and error handling.

My Requests:
- Real request history.
- Live status updates.
- Donor responses.
- Cancellation.

Donate:
- Donor availability.
- Donor preferences.
- Donor profile management.

Incoming Requests:
- Real incoming requests.
- Accept and decline functionality.

Donation History:
- Real donation records.

Notifications:
- Real notification history.

Profile:
- Persisted profile changes.

## 8. ADMIN DASHBOARD INTEGRATION

Connect all administrator pages to real database information.

Dashboard:
- Member statistics.
- Donor statistics.
- Request statistics.
- Donation statistics.
- Emergency statistics.

Members:
- Real member records.
- Account status management.

Donors:
- Real donor profiles.
- Availability management.
- Verification status.

Requests:
- Real requests.
- Request responses.
- Administrative review.

Inventory:
- Actual inventory records only.

Hospitals:
- Persisted hospital records.

Emergency:
- Real emergency request tracking.

Donations:
- Real donation records.

Support:
- Persisted support tickets.

Analytics:
- Database-derived charts and statistics.

Audit Logs:
- Real administrative activity.

## 9. DATA CONSISTENCY

Ensure all modules use the same source of truth.

When a request is created:
- It must appear in the recipient dashboard.
- It must appear in administrator monitoring.
- Matching donors should be identified.
- Notifications should be generated.

When a donor responds:
- The response must be persisted.
- The recipient must be notified.
- The administrator should see the updated response status.

When a request is fulfilled:
- The recipient's request status must update.
- Appropriate donation records must be maintained.
- Analytics must reflect the change.

Use database transactions for multi-record operations where appropriate.

## 10. DATABASE AND SECURITY

Inspect existing PostgreSQL schema.

Reuse existing tables.

Create migrations only when required.

Implement:
- Foreign keys.
- Indexes.
- Database constraints.
- Ownership validation.
- Server-side authorization.
- Input validation.
- Secure API endpoints.
- Error handling.
- Audit logging.

Never trust frontend role or ownership information.

Maintain the existing roles:
- MEMBER.
- ADMIN.

There is currently no SUPER_ADMIN role.

Members must never gain administrator access through registration or profile updates.

## 11. REAL-TIME UPDATES

Where supported by existing infrastructure, implement real-time or near-real-time updates for:

- Notifications.
- Donor responses.
- Request statuses.
- Emergency alerts.

If real-time infrastructure is unavailable, use a reliable polling or refresh mechanism.

Do not introduce unnecessary infrastructure dependencies.

## 12. TESTING

Test complete end-to-end scenarios.

SCENARIO A:
A member creates a blood request.

Verify:
- Request saved.
- Potential donors identified.
- Notifications generated.
- Admin can see request.

SCENARIO B:
A donor receives a request.

Verify:
- Donor can view it.
- Donor can accept or decline.
- Response saved.
- Recipient receives notification.

SCENARIO C:
A recipient receives donor responses.

Verify:
- Responses are displayed.
- Recipient can coordinate with donors.
- Status updates correctly.

SCENARIO D:
Request fulfilment.

Verify:
- Completion is confirmed appropriately.
- Donation records are updated.
- Analytics reflect the change.

SCENARIO E:
Security.

Verify:
- Members cannot access other members' private data.
- Members cannot access admin routes.
- Donors cannot respond to unauthorized requests.
- Administrators have authorized access only.

SCENARIO F:
Emergency request.

Verify:
- Critical request is prioritized.
- Matching donors are identified.
- Admin sees emergency alert.
- Responses are tracked.

## 13. QUALITY CHECKS

Run:

pnpm exec tsc --noEmit

git diff --check

Test responsive layouts.

Test all existing routes.

Do not break previous functionality.

Report:
- Completed integrations.
- New database migrations.
- New API endpoints.
- Remaining incomplete workflows.
- Test results.
- Known limitations.

FINAL OBJECTIVE:

Make Hemo Orbit a fully integrated blood donor and emergency request platform where members, donors, recipients and administrators work through one consistent and secure backend.