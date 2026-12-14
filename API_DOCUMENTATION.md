# API Endpoints Documentation

Hemo Orbit Blood Donation Network - Complete API Reference

---

## 🔐 Authentication

All endpoints require user authentication via Better Auth. Include session cookie in requests.

**Base URL:** `http://localhost:3000/api`

---

## 📋 Endpoints Overview

### **Authentication** (Better Auth)
- `POST /api/auth/[...all]` - Handled by Better Auth

### **Blood Requests**
- `GET /api/requests` - Get requests
- `POST /api/requests/:id/fulfill` - Mark request fulfilled

### **Donors**
- `POST /api/donors` - Search available donors

### **Responses**
- `GET /api/responses` - Get donor responses
- `POST /api/responses` - Create donor response
- `PATCH /api/responses/:id` - Accept/decline response

### **Notifications**
- `GET /api/notifications` - Get user notifications
- `POST /api/notifications` - Create notification

---

## 🔑 Detailed Endpoints

## **1. Authentication**

### `POST /api/auth/[...all]`
- **Description:** Better Auth handles all authentication (login, register, verify, etc.)
- **Method:** POST/GET
- **Auth Required:** No (for registration/login)
- **Response:** Auth tokens, session info
- **Status:** Handled by Better Auth

---

## **2. Blood Requests**

### `GET /api/requests`
**Get blood requests**

- **Description:** Fetch blood requests (admin: all, member: own only)
- **Method:** GET
- **Auth Required:** ✅ Yes
- **Query Parameters:** None
- **Response:**
  ```json
  {
    "requests": [
      {
        "id": "uuid",
        "bloodGroup": "O+",
        "units": 2,
        "urgency": "URGENT",
        "status": "PENDING",
        "hospitalName": "City Hospital",
        "city": "Mumbai",
        "state": "Maharashtra",
        "createdAt": "2024-12-13T10:30:00Z",
        "userId": "user-id"
      }
    ],
    "count": 5
  }
  ```
- **Status Codes:**
  - `200` - Success
  - `401` - Unauthorized

**Admin Behavior:** Returns ALL requests with emergency alerts
**Member Behavior:** Returns only their own requests

---

### `POST /api/requests/:id/fulfill`
**Mark request as fulfilled**

- **Description:** Mark a blood request as fulfilled and create donation record
- **Method:** POST
- **Auth Required:** ✅ Yes
- **URL Parameters:**
  - `:id` - Request ID
- **Request Body:**
  ```json
  {
    "action": "fulfill",
    "donationDate": "2024-12-15",
    "units": 2
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "newStatus": "FULFILLED"
  }
  ```
- **Status Codes:**
  - `200` - Success
  - `401` - Unauthorized
  - `403` - Forbidden (not request owner)
  - `404` - Request not found

---

## **3. Donors**

### `POST /api/donors`
**Search available donors**

- **Description:** Search for available donors matching criteria
- **Method:** POST
- **Auth Required:** ✅ Yes
- **Request Body:**
  ```json
  {
    "bloodGroup": "O+",
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India",
    "pincode": "400001",
    "requestId": "optional-request-id"
  }
  ```
- **Response:**
  ```json
  {
    "matches": [
      {
        "id": "donor-id",
        "name": "John D.",
        "bloodGroup": "O+",
        "city": "Mumbai",
        "state": "Maharashtra",
        "verified": true,
        "lastDonationDate": "2024-10-15"
      }
    ],
    "count": 3
  }
  ```
- **Status Codes:**
  - `200` - Success
  - `400` - Invalid blood group
  - `401` - Unauthorized
  - `500` - Server error

**Filters:**
- `bloodGroup` - Exact match (required)
- `city` - Partial match (case-insensitive)
- `state` - Partial match (case-insensitive)
- `country` - Partial match (case-insensitive)
- `pincode` - Partial match (up to 10 chars)

**Privacy:** Names are sanitized (first name + last initial only)

---

## **4. Responses**

### `GET /api/responses`
**Get donor responses to your requests**

- **Description:** Get all responses to user's requests OR get incoming requests if donor
- **Method:** GET
- **Auth Required:** ✅ Yes
- **Query Parameters:**
  - `requestId` (optional) - Get responses for specific request
- **Response (with requestId):**
  ```json
  {
    "responses": [
      {
        "id": "response-id",
        "status": "PENDING",
        "message": "I can donate",
        "createdAt": "2024-12-13T11:00:00Z",
        "donorName": "John D.",
        "donorCity": "Mumbai",
        "donorBloodGroup": "O+"
      }
    ],
    "count": 2
  }
  ```
- **Response (without requestId - incoming requests for donor):**
  ```json
  {
    "incomingRequests": [
      {
        "id": "request-id",
        "bloodGroup": "O+",
        "units": 2,
        "hospitalName": "City Hospital",
        "city": "Mumbai",
        "urgency": "URGENT",
        "createdAt": "2024-12-13T10:30:00Z"
      }
    ],
    "count": 1
  }
  ```
- **Status Codes:**
  - `200` - Success
  - `401` - Unauthorized
  - `403` - Forbidden (not request owner)
  - `404` - Request not found

---

### `POST /api/responses`
**Create donor response to a request**

- **Description:** Donor responds to blood request with intent to donate
- **Method:** POST
- **Auth Required:** ✅ Yes
- **Request Body:**
  ```json
  {
    "requestId": "request-id",
    "responseMessage": "I can donate this blood"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "responseId": "response-id"
  }
  ```
- **Status Codes:**
  - `201` - Created
  - `400` - Invalid request ID or blood group mismatch
  - `401` - Unauthorized
  - `404` - Request not found or not pending
  - `409` - Already responded to this request
  - `500` - Server error

**Validations:**
- Request must exist and be PENDING
- Donor's blood group must match request blood group
- Donor can't respond twice to same request
- Donor must have onboarding complete

**Side Effects:**
- Creates notification for recipient
- Revalidates dashboard cache

---

### `PATCH /api/responses/:id`
**Accept or decline donor response**

- **Description:** Recipient accepts or declines donor's response
- **Method:** PATCH
- **Auth Required:** ✅ Yes
- **URL Parameters:**
  - `:id` - Response ID
- **Request Body:**
  ```json
  {
    "action": "accept"
  }
  ```
  OR
  ```json
  {
    "action": "decline"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "newStatus": "ACCEPTED"
  }
  ```
- **Status Codes:**
  - `200` - Success
  - `400` - Invalid action
  - `401` - Unauthorized
  - `403` - Forbidden (not request owner)
  - `404` - Response not found
  - `500` - Server error

**Actions:**
- `accept` - Response status becomes ACCEPTED
- `decline` - Response status becomes DECLINED

**Side Effects:**
- Creates notification for donor
- Revalidates dashboard cache

---

## **5. Notifications**

### `GET /api/notifications`
**Get user notifications**

- **Description:** Fetch user's notifications with optional unread filter
- **Method:** GET
- **Auth Required:** ✅ Yes
- **Query Parameters:**
  - `unreadOnly` (optional) - Set to `true` for unread only
- **Response:**
  ```json
  {
    "notifications": [
      {
        "id": "notification-id",
        "userId": "user-id",
        "category": "RESPONSES",
        "title": "Donor responded",
        "message": "A donor has responded to your O+ request",
        "relatedRequestId": "request-id",
        "readAt": null,
        "createdAt": "2024-12-13T11:00:00Z"
      }
    ],
    "unreadCount": 3,
    "total": 15
  }
  ```
- **Status Codes:**
  - `200` - Success
  - `401` - Unauthorized
  - `500` - Server error

**Filters:**
- `unreadOnly=true` - Only notifications where readAt is null

---

### `POST /api/notifications`
**Create notification (internal use)**

- **Description:** Create notification for user (usually called internally)
- **Method:** POST
- **Auth Required:** ❌ No (internal endpoint)
- **Request Body:**
  ```json
  {
    "userId": "user-id",
    "category": "RESPONSES",
    "title": "Donor responded",
    "message": "A donor has responded to your request",
    "relatedRequestId": "request-id"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "notificationId": "notification-id"
  }
  ```
- **Status Codes:**
  - `201` - Created
  - `400` - Missing required fields
  - `500` - Server error

**Deduplication:**
- Skips duplicate notifications within 1 hour
- Same category, same relatedRequestId

**Side Effects:**
- Revalidates `/dashboard/notifications`

---

## 📊 Data Models

### Blood Request
```typescript
{
  id: string
  userId: string
  patientName: string
  bloodGroup: string // A+, A-, B+, B-, AB+, AB-, O+, O-
  units: number
  urgency: "NORMAL" | "URGENT" | "CRITICAL"
  hospitalName: string
  hospitalAddress: string
  state: string
  city: string
  pincode: string
  requiredDate: string (date)
  contactPhone: string
  message?: string
  status: "PENDING" | "FULFILLED" | "CANCELLED" | "EXPIRED"
  createdAt: timestamp
  updatedAt: timestamp
}
```

### Donor Response
```typescript
{
  id: string
  requestId: string
  donorUserId: string
  status: "PENDING" | "ACCEPTED" | "DECLINED"
  responseMessage?: string
  createdAt: timestamp
  updatedAt: timestamp
}
```

### Notification
```typescript
{
  id: string
  userId: string
  category: "RESPONSES" | "REQUESTS" | "DONATIONS" | "ACCOUNT" | "SECURITY"
  title: string
  message: string
  relatedRequestId?: string
  readAt?: timestamp
  createdAt: timestamp
}
```

---

## 🔄 Common Workflows

### **Member Requests Blood**
1. POST `/api/requests` via dashboard form
2. System creates notification for matching donors
3. Donors see request via `/api/responses` (GET without requestId)
4. Donors POST `/api/responses` to respond
5. Member receives notification via `/api/notifications`
6. Member PATCHes `/api/responses/:id` to accept
7. Member POSTs `/api/requests/:id/fulfill` to mark done

### **Member Finds Donors**
1. Member POSTs `/api/donors` with search criteria
2. Gets list of available donors
3. Can view their info and blood group
4. Can create request or respond to existing ones

---

## 🚨 Error Responses

All endpoints return errors in this format:

```json
{
  "error": "Error message"
}
```

**Common Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (not logged in)
- `403` - Forbidden (don't have permission)
- `404` - Not Found
- `409` - Conflict (duplicate response)
- `500` - Internal Server Error

---

## 🔒 Security & Validation

✅ All endpoints require authentication
✅ User ID verified from session
✅ Request ownership verified
✅ Blood group validation
✅ Input sanitization
✅ SQL injection protection via Drizzle ORM
✅ Privacy: Names sanitized in donor search
✅ No duplicate responses allowed

---

## 📝 Notes

- All timestamps are in ISO 8601 format with timezone
- Pagination: Requests limited to 100 items, Donors to 50
- Cache revalidation on mutations via Next.js ISR
- Transactions used for multi-step operations
- Blood groups: 8 valid types (A+, A-, B+, B-, AB+, AB-, O+, O-)

---

## 🧪 Testing

**Using cURL:**

```bash
# Get requests
curl -X GET http://localhost:3000/api/requests \
  -H "Cookie: session=your-session-token"

# Search donors
curl -X POST http://localhost:3000/api/donors \
  -H "Content-Type: application/json" \
  -H "Cookie: session=your-session-token" \
  -d '{"bloodGroup":"O+","city":"Mumbai"}'

# Create response
curl -X POST http://localhost:3000/api/responses \
  -H "Content-Type: application/json" \
  -H "Cookie: session=your-session-token" \
  -d '{"requestId":"req-123","responseMessage":"I can help"}'
```

---

**Last Updated:** December 13, 2024
**Status:** Active & Tested ✅
