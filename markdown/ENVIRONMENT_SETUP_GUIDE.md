# Environment Setup Guide

## 🚨 Issue: Database Connection Error

**Error**: `SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`

**Cause**: The `DATABASE_URL` environment variable is not configured

---

## ✅ Solution: Configure Environment Variables

### Step 1: Create `.env.local` File

A `.env.local` file has been created in the project root. You need to configure it with your database connection details.

```bash
# Project root
.env.local  ← Configure this file
```

### Step 2: Set Database Connection String

Edit `.env.local` and set your `DATABASE_URL`:

```env
DATABASE_URL=postgresql://username:password@host:port/database_name
```

### Step 3: Choose Your Database Option

#### Option A: Local PostgreSQL Development

If you have PostgreSQL installed locally:

```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/hemo_orbit
```

**Setup commands**:
```bash
# Create database
createdb hemo_orbit

# Or via psql
psql -U postgres
CREATE DATABASE hemo_orbit;
```

#### Option B: Docker PostgreSQL

Using Docker for local development:

```bash
# Start PostgreSQL container
docker run --name hemo-orbit-postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=hemo_orbit \
  -p 5432:5432 \
  -d postgres:15

# Connection string
DATABASE_URL=postgresql://postgres:password@localhost:5432/hemo_orbit
```

#### Option C: Vercel Postgres

For production on Vercel:

```env
DATABASE_URL=postgresql://user:password@ep-xxxxx.xxxxx.postgres.vercel-storage.com:5432/verceldb
```

**Get this from**: Vercel Project Settings → Data → Postgres

#### Option D: Railway

For production on Railway:

```env
DATABASE_URL=postgresql://user:password@containers-us-west-XXX.railway.app:XXXX/railway
```

**Get this from**: Railway Project → Database → Connect

#### Option E: AWS RDS

For production on AWS:

```env
DATABASE_URL=postgresql://user:password@hemo-orbit.xxxxx.us-east-1.rds.amazonaws.com:5432/hemo_orbit
```

---

## 📋 Complete Configuration

### Minimal Setup (Development)

```env
# REQUIRED: Database connection
DATABASE_URL=postgresql://postgres:password@localhost:5432/hemo_orbit

# Optional: Email (use defaults for testing)
# RESEND_API_KEY=
# RESEND_FROM_EMAIL=noreply@hemoorbit.org
```

### Full Setup (Production)

```env
# Database (required)
DATABASE_URL=postgresql://user:password@host:port/database

# Email (required for production)
RESEND_API_KEY=re_xxxxxxxxxxxxx
RESEND_FROM_EMAIL=noreply@hemoorbit.org

# Authentication (optional, auto-detected)
BETTER_AUTH_URL=https://yourdomain.com
BETTER_AUTH_TRUSTED_ORIGINS=https://yourdomain.com

# Vercel specific (auto-detected)
VERCEL_URL=yourdomain.vercel.app
```

---

## 🔍 Verify Connection

After configuring `.env.local`, verify the connection:

```bash
# 1. Install psql client (if not installed)
# macOS: brew install postgresql
# Windows: https://www.postgresql.org/download/windows/
# Linux: sudo apt-get install postgresql-client

# 2. Test connection
psql $DATABASE_URL -c "SELECT NOW();"

# 3. Expected output: Current timestamp
#    If error: Check your DATABASE_URL
```

---

## 🚀 Next Steps After Configuration

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Run Database Migration (Phase 4.1)
```bash
# Apply Phase 4.1 schema changes
psql $DATABASE_URL < DATABASE_MIGRATION_GUIDE.md

# Or manually run SQL from DATABASE_MIGRATION_GUIDE.md
```

### 3. Start Development Server
```bash
pnpm dev
```

The app should now be available at `http://localhost:3000`

### 4. Test the Connection
Visit `http://localhost:3000/register` - should load without errors

---

## 🐛 Troubleshooting

### Error: "client password must be a string"
**Cause**: DATABASE_URL not set or empty  
**Fix**: Ensure DATABASE_URL is set in `.env.local`

```env
# ✅ Correct
DATABASE_URL=postgresql://user:password@localhost:5432/db

# ❌ Wrong (empty)
DATABASE_URL=

# ❌ Wrong (missing credentials)
DATABASE_URL=postgresql://localhost:5432/db
```

### Error: "connect ECONNREFUSED 127.0.0.1:5432"
**Cause**: PostgreSQL not running  
**Fix**: Start PostgreSQL service

```bash
# macOS (Homebrew)
brew services start postgresql

# Windows (Services)
# Services.msc → PostgreSQL → Start

# Linux (systemd)
sudo systemctl start postgresql

# Docker
docker start hemo-orbit-postgres
```

### Error: "database 'hemo_orbit' does not exist"
**Cause**: Database not created  
**Fix**: Create the database

```bash
# Create database
createdb hemo_orbit

# Or via psql
psql -U postgres -c "CREATE DATABASE hemo_orbit;"
```

### Error: "password authentication failed"
**Cause**: Wrong username/password  
**Fix**: Verify credentials in CONNECTION_STRING

```bash
# Test connection
psql postgresql://username:password@localhost:5432/hemo_orbit

# If error: Check password with psql admin
psql -U postgres
```

### Error: "host does not resolve to any addresses"
**Cause**: Wrong host name  
**Fix**: Verify host name

```bash
# Check if PostgreSQL accessible
ping localhost
# or
ping your-database-host.com
```

---

## 📝 `.env.local` File Location

```
hemo-orbit-landing-page/
├── .env.local           ← Your configuration file (created)
├── package.json
├── lib/
│   └── db/
│       └── index.ts     ← Reads DATABASE_URL from .env.local
└── ...
```

---

## 🔐 Security Notes

### ✅ `.env.local` is ignored by Git
The file `.env.local` is listed in `.gitignore`, so it won't be committed to version control. This is correct for sensitive data.

### ✅ Never commit credentials
```
✅ Correct: Use .env.local (ignored by git)
❌ Wrong: Hardcode in code
❌ Wrong: Commit .env.local to git
```

### ✅ For team development
Share database credentials through secure channels (1Password, vault, etc.), NOT in git commits.

---

## 🌍 Environment-Specific Configurations

### Development
```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/hemo_orbit_dev
RESEND_API_KEY=                    # Optional (use test email)
```

### Staging
```env
DATABASE_URL=postgresql://user:pwd@staging-db.example.com:5432/hemo_orbit_staging
RESEND_API_KEY=re_staging_key
```

### Production
```env
DATABASE_URL=postgresql://user:pwd@prod-db.example.com:5432/hemo_orbit_prod
RESEND_API_KEY=re_production_key
```

---

## ✅ Verification Checklist

After configuration, verify everything works:

```bash
# 1. Check .env.local exists
test -f .env.local && echo "✓ .env.local exists"

# 2. Check DATABASE_URL set
grep "DATABASE_URL" .env.local | grep -v "^#"

# 3. Test psql connection
psql $DATABASE_URL -c "SELECT NOW();"

# 4. Install dependencies
pnpm install

# 5. Start dev server
pnpm dev

# 6. Visit http://localhost:3000
# Should see Hemo Orbit landing page
```

---

## 📞 Support

If you encounter issues:

1. **Check `.env.local`**
   - File exists in project root
   - DATABASE_URL is set
   - Format is correct (postgresql://user:pwd@host:port/db)

2. **Check PostgreSQL**
   - Service is running
   - Database exists
   - User/password correct
   - Port 5432 (default) is accessible

3. **Check Connection**
   ```bash
   psql $DATABASE_URL -c "SELECT NOW();"
   ```

4. **Review Logs**
   ```bash
   pnpm dev
   # Watch for error messages
   ```

---

**Next Step**: Configure `.env.local` with your database connection, then restart the development server.

```bash
# After editing .env.local:
pnpm dev
```

Expected result: Application loads without "client password" errors.
