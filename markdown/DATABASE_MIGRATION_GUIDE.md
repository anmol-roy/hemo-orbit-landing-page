# Database Migration Guide - Phase 4.1

## Overview

This guide provides step-by-step instructions to migrate your Hemo Orbit PostgreSQL database from Phase 3 to Phase 4.1, adding 4 new tables and extending existing functionality.

---

## ⚠️ Pre-Migration Checklist

Before proceeding with migration:

- [ ] Backup production database
- [ ] Test migration in staging environment first
- [ ] Verify all code is deployed (including lib/db/schema.ts)
- [ ] Ensure database connection is active
- [ ] Have PostgreSQL admin credentials available

---

## 🗄️ New Tables Overview

| Table Name | Purpose | Rows | Complexity |
|-----------|---------|------|-----------|
| `donorResponses` | Track donor responses to requests | Medium | Low |
| `donationRecords` | Record donation transactions | Medium | Medium |
| `emailChangeRequests` | Manage email change workflow | Low | Low |
| `dataExportRequests` | Track GDPR export requests | Low | Low |

---

## 🔄 Migration Steps

### Step 1: Prepare Environment

```bash
# 1. Navigate to project directory
cd d:\d\hemo-orbit-landing-page

# 2. Verify environment variables
echo $DATABASE_URL

# 3. Test database connection
psql $DATABASE_URL -c "SELECT NOW();"
```

### Step 2: Backup Production Database

```bash
# Create backup file
pg_dump $DATABASE_URL > backup_phase_4_1_$(date +%Y%m%d_%H%M%S).sql

# Verify backup
ls -lh backup_phase_4_1_*.sql
```

### Step 3: Run Migration SQL

Execute the following SQL commands in your PostgreSQL database:

```sql
-- ============================================================================
-- Phase 4.1 Database Migration
-- New tables: donorResponses, donationRecords, emailChangeRequests, dataExportRequests
-- ============================================================================

-- Table 1: Donor Responses
-- ============================================================================
CREATE TABLE IF NOT EXISTS donor_responses (
  id TEXT PRIMARY KEY,
  requestId TEXT NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
  donorUserId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
  responseMessage TEXT,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(requestId, donorUserId)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_donor_responses_request ON donor_responses(requestId);
CREATE INDEX IF NOT EXISTS idx_donor_responses_donor ON donor_responses(donorUserId);
CREATE INDEX IF NOT EXISTS idx_donor_responses_status ON donor_responses(status);

-- Table 2: Donation Records
-- ============================================================================
CREATE TABLE IF NOT EXISTS donation_records (
  id TEXT PRIMARY KEY,
  requestId TEXT REFERENCES blood_requests(id) ON DELETE SET NULL,
  donorUserId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  recipientUserId TEXT REFERENCES "user"(id) ON DELETE CASCADE,
  units INTEGER NOT NULL CHECK (units >= 1 AND units <= 20),
  bloodGroup TEXT NOT NULL CHECK (bloodGroup IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  donationDate DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED')),
  confirmedBy TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  confirmedAt TIMESTAMP WITH TIME ZONE,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_donation_records_donor ON donation_records(donorUserId);
CREATE INDEX IF NOT EXISTS idx_donation_records_recipient ON donation_records(recipientUserId);
CREATE INDEX IF NOT EXISTS idx_donation_records_status ON donation_records(status);
CREATE INDEX IF NOT EXISTS idx_donation_records_donation_date ON donation_records(donationDate);

-- Table 3: Email Change Requests
-- ============================================================================
CREATE TABLE IF NOT EXISTS email_change_requests (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  newEmail TEXT NOT NULL,
  verificationToken TEXT NOT NULL UNIQUE,
  tokenExpiresAt TIMESTAMP WITH TIME ZONE NOT NULL,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  confirmedAt TIMESTAMP WITH TIME ZONE,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(userId, newEmail)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_email_change_requests_user ON email_change_requests(userId);
CREATE INDEX IF NOT EXISTS idx_email_change_requests_token ON email_change_requests(verificationToken);
CREATE INDEX IF NOT EXISTS idx_email_change_requests_expires ON email_change_requests(tokenExpiresAt) WHERE confirmed = false;

-- Table 4: Data Export Requests
-- ============================================================================
CREATE TABLE IF NOT EXISTS data_export_requests (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED', 'EXPIRED')),
  expiresAt TIMESTAMP WITH TIME ZONE NOT NULL,
  downloadUrl TEXT,
  createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  completedAt TIMESTAMP WITH TIME ZONE
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_data_export_requests_user ON data_export_requests(userId);
CREATE INDEX IF NOT EXISTS idx_data_export_requests_status ON data_export_requests(status);
CREATE INDEX IF NOT EXISTS idx_data_export_requests_expires ON data_export_requests(expiresAt);

-- ============================================================================
-- Verification queries (run after migration to verify success)
-- ============================================================================

-- Verify table creation
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests');

-- Verify indexes
SELECT indexname FROM pg_indexes 
WHERE table_name IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests')
ORDER BY table_name, indexname;

-- ============================================================================
```

### Step 4: Verify Migration

```bash
# Connect to database
psql $DATABASE_URL

# Run these commands:
\dt                    # List all tables (should see 4 new tables)
\d donor_responses     # Describe donor_responses table
\d donation_records    # Describe donation_records table
\d email_change_requests  # Describe email_change_requests table
\d data_export_requests   # Describe data_export_requests table

# Count rows (should be 0 for all):
SELECT COUNT(*) FROM donor_responses;
SELECT COUNT(*) FROM donation_records;
SELECT COUNT(*) FROM email_change_requests;
SELECT COUNT(*) FROM data_export_requests;

# Exit
\q
```

### Step 5: Update TypeScript Types

```bash
# TypeScript types are already in lib/db/schema.ts
# Just verify no compilation errors:
pnpm exec tsc --noEmit

# If errors occur, check:
# - Database connection string is correct
# - All tables were created successfully
# - schema.ts imports the new tables
```

### Step 6: Deploy Application

```bash
# Build application
pnpm build

# If build succeeds, deploy to production
# (Deployment method depends on your infrastructure)
```

---

## 🔍 Verification Queries

### Check All New Tables Exist

```sql
-- Should return 4 rows
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests')
ORDER BY table_name;
```

### Check Table Structure

```sql
-- Verify columns for each table
\d donor_responses
\d donation_records
\d email_change_requests
\d data_export_requests
```

### Check Constraints

```sql
-- Foreign key constraints
SELECT constraint_name, table_name, column_name 
FROM information_schema.key_column_usage 
WHERE table_name IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests')
ORDER BY table_name;

-- Check constraints
SELECT constraint_name, table_name, check_clause
FROM information_schema.check_constraints
WHERE table_name IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests')
ORDER BY table_name;

-- Unique constraints
SELECT constraint_name, table_name
FROM information_schema.table_constraints
WHERE table_name IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests')
AND constraint_type = 'UNIQUE'
ORDER BY table_name;
```

### Check Indexes

```sql
-- List all indexes for new tables
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests')
ORDER BY tablename, indexname;
```

---

## 🚨 Rollback Procedure

If something goes wrong, you can rollback using your backup:

```bash
# Restore from backup (WARNING: This overwrites current database)
psql $DATABASE_URL < backup_phase_4_1_YYYYMMDD_HHMMSS.sql

# Verify restoration
psql $DATABASE_URL -c "SELECT COUNT(*) FROM blood_requests;"
```

---

## 📊 Data Migration (If Existing Data)

### Scenario 1: Fresh Database
No action needed. Tables will be empty after migration.

### Scenario 2: Existing Phase 3 Data
Existing data in `user`, `blood_requests`, `member_preferences`, `member_notifications` tables remains unchanged.

### Scenario 3: Need to Seed Test Data

```sql
-- Example: Create test donor response
INSERT INTO donor_responses (
  id, requestId, donorUserId, status, createdAt, updatedAt
) VALUES (
  'test-response-1',
  'HO-2025-ABC123',
  'user-donor-1',
  'ACCEPTED',
  NOW(),
  NOW()
);

-- Example: Create test donation record
INSERT INTO donation_records (
  id, donorUserId, units, bloodGroup, donationDate, status, createdAt, updatedAt
) VALUES (
  'test-donation-1',
  'user-donor-1',
  2,
  'O+',
  CURRENT_DATE,
  'PENDING',
  NOW(),
  NOW()
);
```

---

## 🔒 Data Integrity Checks

After migration, verify data integrity:

```sql
-- Check for orphaned references (should be 0)
SELECT COUNT(*) FROM donor_responses 
WHERE requestId NOT IN (SELECT id FROM blood_requests);

SELECT COUNT(*) FROM donor_responses 
WHERE donorUserId NOT IN (SELECT id FROM "user");

SELECT COUNT(*) FROM donation_records 
WHERE donorUserId NOT IN (SELECT id FROM "user");

-- Check for invalid blood groups (should be 0)
SELECT COUNT(*) FROM donation_records 
WHERE bloodGroup NOT IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');

-- Check for invalid units (should be 0)
SELECT COUNT(*) FROM donation_records 
WHERE units < 1 OR units > 20;

-- Check for invalid statuses (should be 0)
SELECT COUNT(*) FROM donor_responses 
WHERE status NOT IN ('PENDING', 'ACCEPTED', 'DECLINED');

SELECT COUNT(*) FROM donation_records 
WHERE status NOT IN ('PENDING', 'CONFIRMED');
```

---

## ⚡ Performance Optimization

### Add Query Optimization

```sql
-- Analyze tables for query planner
ANALYZE donor_responses;
ANALYZE donation_records;
ANALYZE email_change_requests;
ANALYZE data_export_requests;

-- Check index usage statistics
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
WHERE tablename IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests');
```

### Monitor Table Growth

```sql
-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('donor_responses', 'donation_records', 'email_change_requests', 'data_export_requests')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

---

## 🔧 Troubleshooting

### Issue: "relation 'blood_requests' does not exist"
**Cause**: Referenced table not found  
**Solution**: Ensure Phase 3 database was set up correctly first

### Issue: "duplicate key value violates unique constraint"
**Cause**: Duplicate record attempted  
**Solution**: Check if running migration twice. Idempotent SQL uses `IF NOT EXISTS`

### Issue: "invalid value for units"
**Cause**: CHECK constraint violation  
**Solution**: Units must be between 1 and 20

### Issue: "invalid blood group"
**Cause**: CHECK constraint violation  
**Solution**: Blood group must be A+, A-, B+, B-, AB+, AB-, O+, or O-

### Issue: TypeScript errors after migration
**Cause**: Types not matching schema  
**Solution**: Run `pnpm exec tsc --noEmit` to identify issues

---

## 📝 Migration Checklist

```
Pre-Migration:
- [ ] Database backed up
- [ ] Code deployed (schema.ts updated)
- [ ] Environment variables set
- [ ] Database connection tested

During Migration:
- [ ] SQL executed without errors
- [ ] All 4 tables created
- [ ] All indexes created
- [ ] No foreign key violations

Post-Migration:
- [ ] 4 tables verified
- [ ] Constraints verified
- [ ] Indexes verified
- [ ] Table structure confirmed
- [ ] Data integrity checks passed
- [ ] TypeScript compilation succeeds
- [ ] Application deployed

Verification:
- [ ] Donor response system works
- [ ] Donation records working
- [ ] Email change workflow working
- [ ] Data export working
- [ ] All authorization checks pass
```

---

## 📞 Support

If you encounter issues during migration:

1. **Check logs**: `pnpm build` output
2. **Review backup**: Can restore if needed
3. **Verify SQL**: All SQL provided is idempotent (safe to re-run)
4. **Test environment**: Always test in staging first

---

## ✅ Migration Success Indicators

After successful migration:

✅ All 4 new tables created with correct structure  
✅ All indexes created for performance  
✅ All constraints enforced (foreign keys, checks, unique)  
✅ Zero data integrity issues  
✅ TypeScript compilation succeeds  
✅ Application builds without errors  
✅ Server actions accessible  

---

**Last Updated**: February 14, 2025  
**Version**: Phase 4.1  
**Database**: PostgreSQL (pg 8.23.1)
