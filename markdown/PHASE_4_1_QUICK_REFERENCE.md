# Phase 4.1 Quick Reference Guide

## 🎯 What's New

### 1. Donor Response System
Donors can now accept or decline blood requests matching their blood group.

```typescript
// Donor views incoming requests
const { requests } = await getIncomingRequests({ bloodGroup: "O+" });

// Donor accepts a request
await submitDonorResponse({
  requestId: "HO-2025-ABC123",
  status: "ACCEPTED",
  message: "I'm available on February 15"
});

// Recipient views responses
const { responses } = await getRequestResponses("HO-2025-ABC123");
// Returns: [{ donorName: "John M.", status: "ACCEPTED", createdAt: ... }]
```

### 2. Donation Tracking
Record and confirm donations with full history.

```typescript
// Donor records donation
await createDonationRecord({
  units: 2,
  bloodGroup: "O+",
  donationDate: "2025-02-14",
  requestId: "HO-2025-ABC123",
  recipientUserId: "user123"
});

// Confirm donation (by donor or recipient)
await confirmDonation(recordId);

// View donation history
const { records, stats } = await getDonationHistory();
// stats: { totalDonations: 5, totalUnits: 10, pendingConfirmation: 1 }
```

### 3. Account Management
Secure email changes and account settings.

```typescript
// Request email change
await requestEmailChange({ newEmail: "newemail@example.com" });
// → Sends verification email, creates 24-hour token

// Confirm email change (user clicks link)
await confirmEmailChange(token);
// → Updates user.email, marks emailChangeRequests.confirmed = true

// Get account settings
const { account } = await getAccountSettings();
// Returns: id, email, name, phoneNumber, emailVerified, createdAt
```

### 4. Personal Data Export
GDPR-compliant data download.

```typescript
// Request export
const { requestId } = await requestDataExport();
// → Creates request with 7-day expiry

// Generate export
const { data } = await generateDataExport();
// data: { profile, preferences, bloodRequests, donationHistory, notifications }
```

---

## 📂 File Structure

```
app/dashboard/
├── donor-response-actions.ts    ← Donor response workflows
├── donation-actions.ts          ← Donation tracking
├── account-actions.ts           ← Account management & data export
└── ...existing files

lib/db/
└── schema.ts                    ← 4 new database tables

__tests__/
└── phase-4-integration.test.ts  ← Test plan (71 scenarios)

Documentation/
├── PHASE_4_1_IMPLEMENTATION.md  ← Full documentation
├── PHASE_4_1_STATUS.md          ← Status report
└── PHASE_4_1_QUICK_REFERENCE.md ← This file
```

---

## 🔐 Security Summary

### Authorization Checks
Every action validates:
1. ✅ User is authenticated (session exists)
2. ✅ User role is MEMBER
3. ✅ Onboarding is complete
4. ✅ User owns the resource (if applicable)

### Input Validation
All inputs validated for:
- Length limits (80-500 chars depending on field)
- Format validation (email, date, blood group)
- Range checking (units 1-20)
- Enum constraints (status values)

### Privacy Protections
- Donor names masked: "FirstName M."
- Contact phone filtered from request details
- Email tokens random + single-use
- Sensitive operations logged server-side only

---

## 🧪 Testing Checklist

### Manual Testing (71 scenarios in test file)

**Before deploying to production, verify:**

#### Donor Response System
- [ ] Donor A views 10+ incoming requests (filtered by blood group)
- [ ] Donor A accepts request → Recipient B gets notification
- [ ] Donor A declines request → Recipient B gets notification
- [ ] Donor A cannot respond twice to same request
- [ ] Recipient B sees masked donor names in responses
- [ ] Recipient B marks request as FULFILLED → Donors notified

#### Donation Records
- [ ] Donor A creates donation record (pending)
- [ ] Donor A cannot create donation with units > 20
- [ ] Recipient B confirms donation → Donor A notified
- [ ] Donor A's lastDonationDate updates
- [ ] Only confirmed donations count in stats
- [ ] Donation history shows 50+ records (paginated)

#### Account Management
- [ ] Member A requests email change
- [ ] Verification email sent to new address
- [ ] Invalid email rejected
- [ ] Duplicate email detected
- [ ] Token expires after 24 hours
- [ ] Email changed after confirmation

#### Data Export
- [ ] Member A requests export (creates record with 7-day expiry)
- [ ] Member A cannot have 2 pending exports
- [ ] Export includes all user data (profile, preferences, requests, donations)
- [ ] Only own data can be exported

#### Multi-Participation
- [ ] DONATE user can respond to requests
- [ ] REQUEST user can create requests
- [ ] BOTH user can do both
- [ ] User can transition from DONATE to BOTH

---

## 🗄️ Database Changes

### SQL for Migration

```sql
-- New table 1: Donor responses
CREATE TABLE donor_responses (
  id TEXT PRIMARY KEY,
  requestId TEXT NOT NULL,
  donorUserId TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  responseMessage TEXT,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(requestId, donorUserId)
);
CREATE INDEX idx_donor_responses_request ON donor_responses(requestId);
CREATE INDEX idx_donor_responses_donor ON donor_responses(donorUserId);

-- New table 2: Donation records
CREATE TABLE donation_records (
  id TEXT PRIMARY KEY,
  requestId TEXT,
  donorUserId TEXT NOT NULL,
  recipientUserId TEXT,
  units INTEGER NOT NULL CHECK (units >= 1 AND units <= 20),
  bloodGroup TEXT NOT NULL,
  donationDate DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  confirmedBy TEXT,
  confirmedAt TIMESTAMP WITH TIME ZONE,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_donation_records_donor ON donation_records(donorUserId);
CREATE INDEX idx_donation_records_recipient ON donation_records(recipientUserId);

-- New table 3: Email change requests
CREATE TABLE email_change_requests (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  newEmail TEXT NOT NULL,
  verificationToken TEXT NOT NULL UNIQUE,
  tokenExpiresAt TIMESTAMP WITH TIME ZONE NOT NULL,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  confirmedAt TIMESTAMP WITH TIME ZONE,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_email_change_requests_user ON email_change_requests(userId);

-- New table 4: Data export requests
CREATE TABLE data_export_requests (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  expiresAt TIMESTAMP WITH TIME ZONE NOT NULL,
  downloadUrl TEXT,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  completedAt TIMESTAMP WITH TIME ZONE
);
CREATE INDEX idx_data_export_requests_user ON data_export_requests(userId);
```

---

## 🚀 Implementation Workflow

### Step 1: Database Migration
```bash
# 1. Backup production database
# 2. Run migration SQL (see above)
# 3. Verify tables created: psql your_db_name -c "\dt"
```

### Step 2: Deploy Code
```bash
# 1. Pull latest branch
git pull origin main

# 2. TypeScript check
pnpm exec tsc --noEmit

# 3. Build
pnpm build

# 4. Test
pnpm run test

# 5. Deploy to Vercel/server
```

### Step 3: Frontend Development
```bash
# Create dashboard pages (see Phase 4.2)
# - /dashboard/find-blood (incoming requests)
# - /dashboard/donate (donation recording)
# - /dashboard/account-settings (email change)
# - /dashboard/data-privacy (export & deletion)
```

---

## 📊 API Response Examples

### Get Incoming Requests
```json
{
  "requests": [
    {
      "id": "HO-2025-ABC123",
      "patientName": "John Smith",
      "bloodGroup": "O+",
      "units": 2,
      "urgency": "URGENT",
      "hospitalName": "St. Mary's Hospital",
      "hospitalAddress": "123 Main St, Anytown",
      "state": "CA",
      "city": "San Francisco",
      "requiredDate": "2025-02-15",
      "message": "Emergency blood needed for surgery",
      "status": "PENDING",
      "createdAt": "2025-02-13T10:30:00Z"
    }
  ]
}
```

### Submit Donor Response
```json
// Request
{
  "requestId": "HO-2025-ABC123",
  "status": "ACCEPTED",
  "message": "I can donate on Feb 15 morning"
}

// Response
{
  "success": true,
  "message": "Response accepted."
}
```

### Get Request Responses
```json
{
  "responses": [
    {
      "id": "resp-123",
      "status": "ACCEPTED",
      "message": "I can donate",
      "donorName": "John M.",
      "donorCity": "San Francisco",
      "donorState": "CA",
      "createdAt": "2025-02-13T12:00:00Z"
    }
  ],
  "request": {
    "id": "HO-2025-ABC123",
    "status": "PENDING",
    "bloodGroup": "O+",
    "units": 2,
    "urgency": "URGENT"
  }
}
```

### Create Donation Record
```json
// Request
{
  "units": 2,
  "bloodGroup": "O+",
  "donationDate": "2025-02-14",
  "requestId": "HO-2025-ABC123",
  "recipientUserId": "user-456"
}

// Response
{
  "success": true,
  "recordId": "donation-789"
}
```

### Get Donation History
```json
{
  "records": [
    {
      "id": "donation-789",
      "units": 2,
      "bloodGroup": "O+",
      "donationDate": "2025-02-14",
      "status": "CONFIRMED",
      "requestId": "HO-2025-ABC123",
      "confirmedAt": "2025-02-14T14:30:00Z"
    }
  ],
  "stats": {
    "totalDonations": 5,
    "totalUnits": 10,
    "pendingConfirmation": 1
  }
}
```

### Request Email Change
```json
// Request
{
  "newEmail": "newemail@example.com"
}

// Response
{
  "success": true,
  "message": "Verification email sent to your new address."
}
```

### Generate Data Export
```json
{
  "success": true,
  "data": {
    "exportDate": "2025-02-14T10:30:00Z",
    "profile": {
      "id": "user-123",
      "name": "John Doe",
      "email": "john@example.com",
      "phoneNumber": "+1-555-0100",
      "bloodGroup": "O+",
      "dateOfBirth": "1990-01-15",
      "country": "United States",
      "state": "California",
      "city": "San Francisco"
    },
    "preferences": {
      "donorAvailable": true,
      "lastDonationDate": "2025-02-14",
      "donationRequestsConsent": true,
      "recipientNotifications": true
    },
    "bloodRequests": [ /* array of requests */ ],
    "donationHistory": [ /* array of donations */ ],
    "notifications": [ /* array of notifications */ ]
  }
}
```

---

## 🐛 Common Issues & Troubleshooting

### "Your session has expired"
- **Cause**: Not authenticated or session expired
- **Fix**: Call `getMemberId()` which validates session
- **User Message**: "Your session has expired. Please sign in again."

### "Only pending requests can be cancelled"
- **Cause**: Request already FULFILLED or CANCELLED
- **Fix**: Check bloodRequests.status in database
- **User Message**: Accurate - request must be PENDING

### "You have already responded to this request"
- **Cause**: Donor responded twice to same request
- **Fix**: Check donorResponses table for (requestId, donorUserId) pair
- **User Message**: Accurate - duplicate prevention working

### "Blood group does not match"
- **Cause**: Donor blood group ≠ request blood group
- **Fix**: Ensure donor profile has correct blood group
- **User Message**: Accurate - safety check for blood compatibility

### "Verification link is invalid or expired"
- **Cause**: Token doesn't exist or tokenExpiresAt passed
- **Fix**: Create new email change request (24-hour window)
- **User Message**: Accurate - need to restart process

### "Email is already in use"
- **Cause**: New email matches existing user
- **Fix**: Member should use unique email or contact support
- **User Message**: Accurate - email must be unique

---

## 📈 Performance Notes

### Query Optimization
- Indexes created on common filter columns
- Recommended indexes:
  - donorResponses(requestId, donorUserId) - unique
  - donationRecords(donorUserId) - for donor history
  - donationRecords(recipientUserId) - for recipient history

### Pagination
- Request responses: Max 50 (hardcoded limit)
- Donation history: Max 50 (hardcoded limit)
- Incoming requests: Max 50 (hardcoded limit)
- Recommended: Implement cursor-based pagination for phase 4.2

### Caching Opportunities
- Incoming requests (donor's blood group static)
- Request responses (after submission, relatively static)
- Donation history (append-only, cache most recent)

---

## 🔄 Multi-Participation Matrix

| Capability | DONATE | REQUEST | BOTH |
|-----------|--------|---------|------|
| View incoming requests | ✅ | ❌ | ✅ |
| Accept/decline requests | ✅ | ❌ | ✅ |
| Create blood requests | ❌ | ✅ | ✅ |
| View request responses | ❌ | ✅ | ✅ |
| Record donations | ✅ | ❌ | ✅ |
| Confirm donations | ✅ | ✅ | ✅ |
| View donation history | ✅ | ❌ | ✅ |
| View received donations | ❌ | ✅ | ✅ |

---

## 📚 Additional Resources

- **Full Implementation Doc**: `PHASE_4_1_IMPLEMENTATION.md`
- **Status Report**: `PHASE_4_1_STATUS.md`
- **Test Plan**: `__tests__/phase-4-integration.test.ts`
- **Database Schema**: `lib/db/schema.ts`
- **Server Actions**: `app/dashboard/*-actions.ts`

---

## ✅ Verification Checklist

Before considering Phase 4.1 complete:

- [ ] TypeScript compilation: `pnpm exec tsc --noEmit` returns 0
- [ ] Database migration: All 4 tables created
- [ ] Server actions: All 16 functions callable
- [ ] Authorization: Session checks pass
- [ ] Input validation: All constraints enforced
- [ ] Privacy: Names masked, data filtered
- [ ] Error handling: Friendly messages shown
- [ ] Tests: 71 scenarios documented
- [ ] Documentation: All files created

---

**Last Updated**: February 14, 2025  
**Phase**: 4.1 Complete  
**Status**: Ready for Frontend Implementation
