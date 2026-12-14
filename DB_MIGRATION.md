# Database Migration Guide

Your Neon PostgreSQL database needs tables to be created. Follow these steps:

## Option 1: Run the Migration Script (Recommended)

```bash
pnpm db:migrate
```

This will create all necessary tables in your Neon database.

---

## Option 2: Manual SQL in Neon Console

If the script fails, run the SQL manually:

1. Go to https://console.neon.tech
2. Select your project → SQL Editor
3. Copy and run the SQL from `scripts/migrate-db.ts`

---

## Tables Created

✓ user - Member accounts  
✓ blood_requests - Blood donation requests  
✓ donation_records - Completed donations  
✓ member_preferences - Donor/recipient settings  
✓ session - Login sessions  
✓ account - Auth provider accounts  
✓ verification - Email verification tokens  
✓ member_notifications - User notifications  
✓ support_tickets - Help tickets  
✓ donor_responses - Donor responses to requests  

---

## After Migration

```bash
# Restart dev server
pnpm dev
```

Then:
- Register admin: http://localhost:3000/admin-register
- Login: http://localhost:3000/login
- Access admin dashboard: http://localhost:3000/admin

---

## Troubleshooting

**Error: "relation X does not exist"**
→ Run the migration again or check if all tables were created

**Migration fails to connect**
→ Check `DATABASE_URL` in `.env.local`

**Still getting errors after migration**
→ Restart the dev server with `pnpm dev`
