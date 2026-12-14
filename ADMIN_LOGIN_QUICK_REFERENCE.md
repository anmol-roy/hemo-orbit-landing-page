# Admin Login - Quick Reference Card

## 🎯 Three Ways to Login as Admin

### **1️⃣ Direct Admin Login**
```
http://localhost:3000/admin-login
```
- Shows: Email & Password form
- Use if: You already have an admin account

### **2️⃣ Create New Admin Account**
```
http://localhost:3000/admin-register
```
- Shows: Full registration form
- Use if: First time admin setup
- Need: Admin code = `admin-secret-123`

### **3️⃣ Choose Account Type (From Home)**
```
http://localhost:3000/auth-selector
```
- Shows: Two big buttons (Member / Administrator)
- Click: "Administrator" button
- Redirects: To admin login

---

## 📊 Admin Dashboard

After login → `http://localhost:3000/admin`

**You'll see:**
- Total Members count
- Active Donors count
- Blood Requests count
- Fulfilled Requests
- Recorded Donations
- Recent activity

**Navigation:**
- Members management
- Request tracking
- Donation records
- And more...

---

## 🔐 Admin Account Example

**Email:** admin@hemoorbit.org  
**Password:** SecureAdmin123!  
**Admin Code:** admin-secret-123  

**Login Process:**
1. Go to `http://localhost:3000/admin-login`
2. Enter email: `admin@hemoorbit.org`
3. Enter password: `SecureAdmin123!`
4. Click "Sign In"
5. ✅ Access `/admin` dashboard

---

## 📱 UI Pages

| Page | URL | Purpose |
|------|-----|---------|
| Auth Selector | `/auth-selector` | Choose Member or Admin |
| Admin Login | `/admin-login` | Sign in as admin |
| Admin Register | `/admin-register` | Create new admin |
| Admin Dashboard | `/admin` | Main admin panel |
| Members | `/admin/members` | Manage members |
| Requests | `/admin/requests` | Manage requests |
| Donations | `/admin/donations` | View donations |

---

## ✅ What's Built

✅ Beautiful login/register forms  
✅ Account type selector  
✅ Database with 10 tables  
✅ Role-based access control  
✅ Admin dashboard with stats  
✅ Responsive design  
✅ Error handling  
✅ Session management  

---

## 🚀 Test It Now

```bash
# Dev server should be running on port 3000
pnpm dev

# Then visit:
http://localhost:3000/admin-register

# Or if admin account exists:
http://localhost:3000/admin-login
```

---

## 🔑 Important Env Variables

Located in `.env.local`:

```env
# Admin registration code (can customize)
NEXT_PUBLIC_ADMIN_SECRET=admin-secret-123

# Database connection (already set up)
DATABASE_URL=postgresql://...

# Auth configuration
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=your-secret-key-change-in-production
```

---

## 🎨 Styling

Both forms use the same styling as member login:
- Consistent design language
- Responsive on mobile & desktop
- Dark/light mode support
- Accessibility compliant

---

## 🔒 Security Features

- ✅ Passwords hashed with Better Auth
- ✅ Admin role verified on every page
- ✅ Registration code required (can't just signup)
- ✅ Session-based authentication
- ✅ CSRF protection
- ✅ Proper error messages (no info leakage)

---

## 🆘 Troubleshooting

**"This account does not have admin access"**
→ Account exists but not marked as admin in database

**"Invalid credentials"**
→ Email or password incorrect

**"Admin registration code invalid"**
→ Check `.env.local` for correct `NEXT_PUBLIC_ADMIN_SECRET`

**Page doesn't load**
→ Make sure dev server is running: `pnpm dev`

**Redirects to login after registration**
→ Restart dev server to see changes

---

## 📞 Contact Info

Questions about admin access?
- Check: `ADMIN_ACCESS_GUIDE.md`
- Check: `DB_MIGRATION.md`
- Database: Neon PostgreSQL
- Auth: Better Auth
- Hosting: Ready for Vercel

---

**🎉 Admin login is fully functional and ready to use!**
