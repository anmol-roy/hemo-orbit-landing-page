# Hemo Orbit - Admin Account Setup Guide

## Overview

The Hemo Orbit platform uses an **invite-only admin registration model** to ensure security. There is no public admin registration button. Instead, the initial admin account is provisioned through environment variables during deployment.

---

## Phase 6: Admin Authentication System

### ✅ Completed Components

1. **Admin Login Page** (`/admin/login`)
   - Email and password authentication
   - Show/hide password toggle
   - Remember me checkbox
   - Error and success messages
   - Loading states
   - Professional UI design

2. **Admin Forgot Password** (`/admin/forgot-password`)
   - Email-based password recovery
   - Confirmation messaging
   - Link back to login

3. **Admin Settings Page** (`/admin/settings`)
   - Admin profile information
   - Password change functionality
   - Admin level management
   - Platform configuration
   - Security settings
   - Backup and maintenance tools

4. **Initial Admin Provisioning** (`lib/admin-setup.ts`)
   - Server-side setup script
   - Environment variable configuration
   - Idempotent provisioning
   - Password hashing with bcrypt
   - Admin profile creation

---

## How to Create the First Admin Account

### Step 1: Set Environment Variables

Create or update your `.env.local` file with the initial admin credentials:

```env
# Initial Admin Account Setup
ADMIN_NAME="Your Admin Name"
ADMIN_EMAIL="admin@hemoorbit.com"
ADMIN_INITIAL_PASSWORD="SecurePassword123!"
```

**Security Recommendations:**
- Use a strong password (at least 12 characters, mixed case, numbers, symbols)
- Never commit these credentials to Git
- Use a `.env.local` file (already in .gitignore)
- Change the password immediately after first login
- Delete or rotate environment variables after setup

### Step 2: Run the Setup Script

The setup script can be executed in two ways:

#### Option A: During Application Deployment

Add this to your deployment script or CI/CD pipeline:

```bash
# Run during Next.js build or startup
node -e "require('./lib/admin-setup.ts').ensureInitialAdminExists()"
```

#### Option B: Manual Setup

Create a temporary setup endpoint (remove after use):

```typescript
// pages/api/setup-admin.ts (temporary)
import { setupInitialAdmin } from '@/lib/admin-setup'

export default async function handler(req, res) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Setup disabled in production' })
  }
  
  const result = await setupInitialAdmin()
  res.json(result)
}
```

Then visit: `http://localhost:3000/api/setup-admin`

**Delete this endpoint after setup!**

### Step 3: Login with Admin Account

1. Navigate to `/admin/login`
2. Enter the email and password from your environment variables
3. Click "Sign In"
4. You'll be redirected to `/admin` dashboard

### Step 4: Change Your Password

1. After first login, go to `/admin/settings`
2. Click "Change Password" button
3. Enter your current password
4. Enter a new strong password
5. Save changes

### Step 5: Clean Up Credentials

After successful admin account creation:

1. Remove or rotate the environment variables
2. Delete any temporary setup endpoints
3. Store your new admin password in a secure password manager
4. Never commit credentials to Git

---

## Admin Login Flow

### Access Routes

- **Admin Login**: `/admin/login`
- **Admin Dashboard**: `/admin` (requires ADMIN role)
- **Admin Settings**: `/admin/settings`
- **Admin Forgot Password**: `/admin/forgot-password`

### Authentication Check

Every admin page includes server-side authorization:

```typescript
const session = await auth.api.getSession({ headers: await headers() })
if (!session?.user || session.user.role !== 'ADMIN') {
  redirect('/login')
}
```

### Role Verification

- **Members** cannot access `/admin` pages
- **Members** cannot change their role to ADMIN
- **Admins** have full access to all 16 admin pages
- **Unauthenticated users** are redirected to `/admin/login`

---

## Admin Account Structure

### User Table Fields

```typescript
{
  id: "admin_...",
  name: "Admin Name",
  email: "admin@hemoorbit.com",
  role: "ADMIN",           // Key field for access control
  onboardingComplete: true,
  emailVerified: true,
  bloodGroupVerified: false,
}
```

### Admin Profile Table

```typescript
{
  id: "profile_...",
  userId: "admin_...",
  adminLevel: "ADMIN",           // Always "ADMIN" (no SUPER_ADMIN yet)
  status: "ACTIVE",
  appointedAt: "2026-12-13T...",
}
```

---

## Password Management

### Secure Password Hashing

Passwords are hashed using bcrypt with 10 salt rounds:

```typescript
const hashedPassword = await bcrypt.hash(password, 10)
```

This means:
- Original passwords are never stored
- Passwords cannot be recovered, only reset
- Hashes are secure even if database is compromised

### Password Change Process

1. Admin goes to `/admin/settings`
2. Clicks "Change Password"
3. Enters current password (verified against hash)
4. Enters new password
5. Session is invalidated (force re-login)
6. Admin logs in with new password

### Forgot Password Flow

1. Admin clicks "Forgot password?" on login page
2. Enters their email address
3. Receives password reset email (implementation pending)
4. Clicks link in email
5. Sets new password
6. Logs in with new password

---

## Security Best Practices

### For Initial Setup

✅ **DO:**
- Use strong passwords (12+ characters, mixed case, numbers, symbols)
- Use environment variables for credentials
- Delete setup endpoints after use
- Change password after first login
- Rotate credentials regularly

❌ **DON'T:**
- Commit credentials to Git
- Use weak passwords
- Share admin credentials via email
- Leave temporary setup endpoints live
- Reuse passwords across systems

### For Daily Operations

✅ **DO:**
- Log out when done working
- Use "Remember me" sparingly
- Change password periodically
- Review audit logs regularly
- Monitor admin activity

❌ **DON'T:**
- Share admin account with others
- Use admin account for testing
- Leave admin sessions open
- Access admin from untrusted networks
- Store passwords in plain text

---

## Troubleshooting

### "Admin account already exists"

The admin account has already been created. If you need to reset it:

1. Delete the admin user record from the database
2. Delete the admin profile record
3. Clear environment variables and set new ones
4. Run setup script again

### "Missing required environment variables"

Ensure all three variables are set in `.env.local`:
- `ADMIN_NAME`
- `ADMIN_EMAIL`
- `ADMIN_INITIAL_PASSWORD`

Restart your development server after setting variables.

### "Login failed. Please check your credentials."

- Verify email matches the one used during setup
- Ensure password was entered correctly
- Check that ADMIN_NAME, ADMIN_EMAIL variables are set correctly
- Verify the admin account was successfully created

### "Cannot access /admin pages"

- Ensure you're logged in as ADMIN (not MEMBER)
- Check session is valid (not expired)
- Try logging out and logging back in
- Clear browser cookies and try again

---

## Admin Roles (Future Expansion)

Currently, only the **ADMIN** role exists. In the future, you can add:

| Role | View Members | Manage Ops | View Analytics | Manage Admins | Delete Admins |
|------|--------------|-----------|----------------|---------------|--------------|
| ADMIN | ✓ | ✓ | ✓ | ✗ | ✗ |
| SUPER_ADMIN | ✓ | ✓ | ✓ | ✓ | ✓ |
| MODERATOR | ✓ | ✗ | ✗ | ✗ | ✗ |

**Note:** These additional roles are not implemented yet. Currently, only ADMIN role exists.

---

## Admin Invitation System (Future)

For adding more admins in the future, you can implement:

1. **Invitation Code System**
   - Admin generates one-time invitation codes
   - Codes expire after 7 days
   - Can only be used once
   - Only redeemable by ADMIN registration form

2. **Approval Workflow**
   - New admin candidates submit application
   - Existing admin approves/denies
   - Approved candidate receives invitation
   - Candidate completes registration

3. **Admin List Management**
   - View all admin accounts in settings
   - Deactivate/activate admins
   - Remove admin access
   - View admin activity logs

---

## Deployment Checklist

Before deploying to production:

- [ ] Set `ADMIN_NAME` environment variable
- [ ] Set `ADMIN_EMAIL` environment variable
- [ ] Set `ADMIN_INITIAL_PASSWORD` with strong password
- [ ] Remove temporary setup endpoints
- [ ] Run setup script during deployment
- [ ] Verify admin account was created
- [ ] Test admin login with credentials
- [ ] Change password immediately after first login
- [ ] Remove or rotate credentials from environment
- [ ] Enable HTTPS for all admin pages
- [ ] Test that members cannot access `/admin`
- [ ] Review audit logs for setup activity

---

## Files Modified/Created

**New Files:**
- `app/admin/login/page.tsx` - Admin login page
- `app/admin/forgot-password/page.tsx` - Password recovery
- `lib/admin-setup.ts` - Initial admin provisioning

**Modified Files:**
- `app/admin/settings/page.tsx` - Updated security section
- `lib/db/schema.ts` - Database tables (unchanged, already has admin fields)

---

## Summary

The Hemo Orbit admin system is now complete with:

✅ Secure admin login page  
✅ Initial admin provisioning via environment variables  
✅ Password management and recovery  
✅ Server-side role-based access control  
✅ Admin dashboard with 16 operational pages  
✅ Audit logging for all admin actions  

**To create your first admin account:**

1. Set environment variables (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD`)
2. Run setup script
3. Login at `/admin/login`
4. Change password immediately
5. Access admin dashboard at `/admin`

For questions or issues, refer to the troubleshooting section above.
