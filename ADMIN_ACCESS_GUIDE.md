# Admin Login & Access Guide

## 🎯 Admin Access Flow

Admins can now access the system through these routes:

### **Route 1: Direct Login** (Recommended)
```
http://localhost:3000/admin-login
```
- **Email:** Your admin email
- **Password:** Your admin password
- **Result:** Redirects to admin dashboard at `/admin`

### **Route 2: Choose Account Type**
```
http://localhost:3000/auth-selector
```
- Shows two options: Member or Administrator
- Click "Administrator" button
- Redirects to `/admin-login`

### **Route 3: Create New Admin Account**
```
http://localhost:3000/admin-register
```
- **Full Name:** Your name
- **Email:** Your email
- **Phone:** International format (+1234567890)
- **Password:** 8+ characters
- **Admin Code:** `admin-secret-123`
- **Result:** Auto-logged in as admin

---

## 📊 Admin Dashboard Access

After logging in as admin:

**Dashboard:** http://localhost:3000/admin
- View statistics (members, requests, donations)
- Quick action buttons
- Recent activity

**Sub-pages (all placeholders for now):**
- Members: `/admin/members`
- Requests: `/admin/requests`
- Donations: `/admin/donations`
- Analytics: `/admin/analytics`
- Settings: `/admin/settings`

---

## 🔄 Complete Admin Workflow

### **First Time Setup**

1. **Register as Admin**
   ```
   http://localhost:3000/admin-register
   ```
   - Fill in all fields
   - Use code: `admin-secret-123`
   - Click "Create Admin Account"

2. **Automatically Logged In**
   - Database sets `role = 'ADMIN'`
   - Database sets `onboardingComplete = true`
   - Auto-redirects to `/admin`

3. **Access Dashboard**
   - View statistics
   - Manage members, requests, donations
   - Access admin tools

### **Subsequent Logins**

1. **Go to Admin Login**
   ```
   http://localhost:3000/admin-login
   ```

2. **Enter Credentials**
   - Email (from registration)
   - Password (from registration)

3. **Click Sign In**
   - Redirects to `/admin` dashboard

---

## 🔐 Security Notes

- ✅ Admin registration code is in `.env.local`
- ✅ Passwords hashed with Better Auth
- ✅ Admin role checked on every admin page
- ✅ Non-admins redirected to member dashboard

### Change Admin Code (Production)
```env
# In .env.local
NEXT_PUBLIC_ADMIN_SECRET=your-new-secret-code
```

---

## 🚀 Navigation Map

```
Home Page (/)
├── /auth-selector
│   ├── /login (Member)
│   └── /admin-login (Admin)
├── /register (New Member)
└── /admin-register (New Admin)

After Login:
├── Admin User → /admin (Dashboard)
│   ├── /admin/members
│   ├── /admin/requests
│   ├── /admin/donations
│   └── ...
└── Member User → /dashboard (Dashboard)
    ├── /dashboard/find-blood
    ├── /dashboard/request-blood
    └── ...
```

---

## ✅ Quick Reference

| Action | URL | Requires |
|--------|-----|----------|
| **Choose Account Type** | `/auth-selector` | None |
| **Member Login** | `/login` | Member email & password |
| **Admin Login** | `/admin-login` | Admin email & password |
| **Member Register** | `/register` | Name, email, phone, password |
| **Admin Register** | `/admin-register` | Name, email, phone, password, admin code |
| **Admin Dashboard** | `/admin` | Admin role |

---

## 🔧 Troubleshooting

**"This account does not have admin access"**
→ Account exists but `role != 'ADMIN'` in database

**"Invalid credentials"**
→ Email or password incorrect

**"Admin registration code invalid"**
→ Check `NEXT_PUBLIC_ADMIN_SECRET` in `.env.local`

**Redirects to login after registration**
→ Check if `onboardingComplete = true` was set in database

**"Admin access required" error on /admin**
→ Account doesn't have admin role, or not logged in

---

## 📝 Admin Account Created Example

**Email:** admin@hemoorbit.org  
**Password:** SecurePass123!  
**Admin Code:** admin-secret-123  
**Role:** ADMIN  
**Onboarding:** Complete  

**Login Flow:**
1. Go to http://localhost:3000/admin-login
2. Enter: admin@hemoorbit.org / SecurePass123!
3. Click: Sign In
4. Redirects to: http://localhost:3000/admin ✅
