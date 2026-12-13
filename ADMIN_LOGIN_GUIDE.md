# Admin Login & Access Guide

## Overview

Hemo Orbit has a dedicated admin panel at `/admin`. Admins must have the `ADMIN` role in the database.

## How Admin Login Works

### **Step 1: Create Admin Account**

Go to: `http://localhost:3000/admin-register`

This page requires:
- **Full name** (2+ characters)
- **Email address** (valid email)
- **Phone number** (international format: +1234567890)
- **Password** (8+ characters)
- **Admin registration code** (see below)

### **Step 2: Admin Registration Code**

The registration code is stored in `.env.local`:

```env
NEXT_PUBLIC_ADMIN_SECRET=admin-secret-123
```

**Default code:** `admin-secret-123`

**Important:** Change this in production to a secure random string!

```bash
# Generate a strong code
openssl rand -base64 12
```

### **Step 3: Activate Admin Role (Database)**

After registering, the account exists but has `role = 'MEMBER'`. An existing admin or database admin must activate it:

```sql
UPDATE "user" SET role = 'ADMIN' WHERE email = 'admin@hemoorbit.org';
```

Or using a database client:
1. Connect to your PostgreSQL database (Neon in this case)
2. Run the SQL above with the admin's email

### **Step 4: Login as Admin**

Once the role is activated:
1. Go to `/login`
2. Sign in with admin email and password
3. You'll be redirected to `/admin` dashboard

## Admin Dashboard Access

The admin dashboard at `/admin` is protected. It requires:
- ✅ Authenticated user (`session.user` exists)
- ✅ Admin role (`session.user.role === 'ADMIN'`)
- ✅ Onboarding complete (`session.user.onboardingComplete === true`)

## First Admin Setup (Quickest Method)

If this is your first time and you have database access:

1. **Create a regular account first** (simpler):
   - Go to `/register`
   - Fill in name, email, phone
   - Set password

2. **Promote to admin in database**:
   ```sql
   UPDATE "user" SET role = 'ADMIN', onboardingComplete = true WHERE email = 'your-email@example.com';
   ```

3. **Login** at `/login`

4. **Access admin dashboard** at `/admin`

## Security Notes

- 🔐 Change `NEXT_PUBLIC_ADMIN_SECRET` in production
- 🔐 Use strong passwords (8+ characters, mixed case)
- 🔐 Regularly audit admin users in the database
- 🔐 Admin registration is **not** self-service in production—implement approval workflow

## Troubleshooting

### "Not authorized" error
**Issue:** You're logged in but see "Not authorized"  
**Fix:** Check that your user has `role = 'ADMIN'` in the database

### "Onboarding incomplete" error
**Issue:** Admin exists but onboarding isn't done  
**Fix:** Set `onboardingComplete = true` in the database

### "Invalid admin registration code"
**Issue:** Wrong code entered at `/admin/register`  
**Fix:** Check the `NEXT_PUBLIC_ADMIN_SECRET` in `.env.local`

### Database connection fails
**Issue:** "client password must be a string" error  
**Fix:** Ensure `DATABASE_URL` is set in `.env.local` (Neon connection is already configured)

## Admin Features Available

After login, admins can:
- 📊 View dashboard statistics
- 👥 Manage members
- 🩸 Review blood requests
- 🚨 Handle emergency alerts
- 📋 View donation records
- ⚙️ System administration

---

**Current Setup:**
- Database: Neon PostgreSQL ✓
- Authentication: Better Auth ✓
- Admin Registration: Available at `/admin/register`
- Admin Dashboard: Available at `/admin`
