import { boolean, date, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  phoneNumber: text('phoneNumber').notNull().unique(),
  role: text('role').notNull().default('MEMBER'),
  capabilities: text('capabilities'),
  onboardingComplete: boolean('onboardingComplete').notNull().default(false),
  dateOfBirth: date('dateOfBirth', { mode: 'string' }),
  gender: text('gender'),
  country: text('country'),
  state: text('state'),
  city: text('city'),
  locality: text('locality'),
  pincode: text('pincode'),
  bloodGroup: text('bloodGroup'),
  bloodGroupVerified: boolean('bloodGroupVerified').notNull().default(false),
  participationType: text('participationType'),
})

export const memberPreferences = pgTable('member_preferences', {
  userId: text('userId').primaryKey(),
  donorAvailable: boolean('donorAvailable'),
  preferredDonationLocation: text('preferredDonationLocation'),
  donorPreferredContactMethod: text('donorPreferredContactMethod'),
  lastDonationDate: date('lastDonationDate', { mode: 'string' }),
  donationRequestsConsent: boolean('donationRequestsConsent').notNull().default(false),
  recipientPreferredContactMethod: text('recipientPreferredContactMethod'),
  emergencyContactName: text('emergencyContactName'),
  emergencyContactPhone: text('emergencyContactPhone'),
  recipientNotifications: boolean('recipientNotifications').notNull().default(true),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const bloodRequests = pgTable('blood_requests', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  patientName: text('patientName').notNull(),
  bloodGroup: text('bloodGroup').notNull(),
  units: integer('units').notNull(),
  urgency: text('urgency').notNull(),
  hospitalName: text('hospitalName').notNull(),
  hospitalAddress: text('hospitalAddress').notNull(),
  state: text('state').notNull(),
  city: text('city').notNull(),
  pincode: text('pincode').notNull(),
  requiredDate: date('requiredDate', { mode: 'string' }).notNull(),
  contactPhone: text('contactPhone').notNull(),
  message: text('message'),
  status: text('status').notNull().default('PENDING'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const supportTickets = pgTable('support_tickets', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  email: text('email').notNull(),
  memberName: text('memberName'),
  topic: text('topic').notNull(),
  message: text('message').notNull(),
  category: text('category').notNull().default('GENERAL'), // GENERAL, TECHNICAL, DONATION, URGENT
  priority: text('priority').notNull().default('NORMAL'), // LOW, NORMAL, HIGH, URGENT
  status: text('status').notNull().default('OPEN'), // OPEN, IN_PROGRESS, RESOLVED, CLOSED
  assignedTo: text('assignedTo'), // admin user ID
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolvedAt', { withTimezone: true }),
})

export const supportReplies = pgTable('support_replies', {
  id: text('id').primaryKey(),
  ticketId: text('ticketId')
    .notNull()
    .references(() => supportTickets.id, { onDelete: 'cascade' }),
  userId: text('userId').notNull(),
  message: text('message').notNull(),
  isAdmin: boolean('isAdmin').notNull().default(false),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const memberNotifications = pgTable('member_notifications', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  relatedRequestId: text('relatedRequestId'),
  readAt: timestamp('readAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
})

export const donorResponses = pgTable('donor_responses', {
  id: text('id').primaryKey(),
  requestId: text('requestId').notNull(),
  donorUserId: text('donorUserId').notNull(),
  status: text('status').notNull().default('PENDING'),
  responseMessage: text('responseMessage'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const donationRecords = pgTable('donation_records', {
  id: text('id').primaryKey(),
  requestId: text('requestId'),
  donorUserId: text('donorUserId').notNull(),
  recipientUserId: text('recipientUserId'),
  units: integer('units').notNull(),
  bloodGroup: text('bloodGroup').notNull(),
  donationDate: date('donationDate', { mode: 'string' }).notNull(),
  status: text('status').notNull().default('PENDING'),
  confirmedBy: text('confirmedBy'),
  confirmedAt: timestamp('confirmedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const emailChangeRequests = pgTable('email_change_requests', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  newEmail: text('newEmail').notNull(),
  verificationToken: text('verificationToken').notNull().unique(),
  tokenExpiresAt: timestamp('tokenExpiresAt', { withTimezone: true }).notNull(),
  confirmed: boolean('confirmed').notNull().default(false),
  confirmedAt: timestamp('confirmedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const dataExportRequests = pgTable('data_export_requests', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  status: text('status').notNull().default('PENDING'),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  downloadUrl: text('downloadUrl'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completedAt', { withTimezone: true }),
})

// ADMIN-SPECIFIC TABLES

export const adminProfiles = pgTable('admin_profiles', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
  adminLevel: text('adminLevel').notNull().default('STANDARD'), // SUPER_ADMIN, ADMIN, MODERATOR
  department: text('department'),
  permissions: text('permissions'), // JSON: comma-separated permission codes
  status: text('status').notNull().default('ACTIVE'),
  appointedBy: text('appointedBy'), // admin user ID
  appointedAt: timestamp('appointedAt', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const hospitalRecords = pgTable('hospital_records', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  registrationNumber: text('registrationNumber'),
  hospitalType: text('hospitalType'), // GOVERNMENT, PRIVATE, NGO, TRUST, etc.
  contactPerson: text('contactPerson'),
  address: text('address').notNull(),
  state: text('state').notNull(),
  city: text('city').notNull(),
  pincode: text('pincode').notNull(),
  contactNumber: text('contactNumber').notNull(),
  email: text('email').notNull(),
  bloodServices: text('bloodServices'), // JSON array
  operatingHours: text('operatingHours'), // e.g., "09:00-17:00"
  verified: boolean('verified').notNull().default(false),
  status: text('status').notNull().default('ACTIVE'), // ACTIVE, INACTIVE
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const inventoryUnits = pgTable('inventory_units', {
  id: text('id').primaryKey(),
  unitIdentifier: text('unitIdentifier').notNull().unique(),
  bloodGroup: text('bloodGroup').notNull(),
  componentType: text('componentType').notNull(), // WHOLE_BLOOD, PLASMA, RBC, PLATELETS, etc.
  collectionDate: date('collectionDate', { mode: 'string' }).notNull(),
  expiryDate: date('expiryDate', { mode: 'string' }).notNull(),
  collectionCentre: text('collectionCentre'),
  sourceReference: text('sourceReference'),
  status: text('status').notNull().default('AVAILABLE'), // AVAILABLE, RESERVED, USED, EXPIRED
  hospitalId: text('hospitalId').references(() => hospitalRecords.id, { onDelete: 'set null' }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const donationCamps = pgTable('donation_camps', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  startDate: timestamp('startDate', { withTimezone: true }).notNull(),
  endDate: timestamp('endDate', { withTimezone: true }).notNull(),
  venue: text('venue').notNull(),
  address: text('address'),
  state: text('state'),
  pincode: text('pincode'),
  hospitalId: text('hospitalId').references(() => hospitalRecords.id, { onDelete: 'set null' }),
  city: text('city').notNull(),
  registrationCapacity: integer('registrationCapacity').notNull().default(0),
  status: text('status').notNull().default('PUBLISHED'), // DRAFT, PUBLISHED, CANCELLED, COMPLETED
  image: text('image'), // Image URL
  organizer: text('organizer'),
  createdBy: text('createdBy').notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completedAt', { withTimezone: true }),
})

export const campRegistrations = pgTable('camp_registrations', {
  id: text('id').primaryKey(),
  campId: text('campId').notNull().references(() => donationCamps.id, { onDelete: 'cascade' }),
  memberId: text('memberId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('REGISTERED'), // REGISTERED, ATTENDED, MISSED, CANCELLED
  attendedAt: timestamp('attendedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const appointments = pgTable('appointments', {
  id: text('id').primaryKey(),
  memberId: text('memberId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  campId: text('campId').references(() => donationCamps.id, { onDelete: 'set null' }),
  venueOrCentre: text('venueOrCentre').notNull(),
  appointmentDate: timestamp('appointmentDate', { withTimezone: true }).notNull(),
  status: text('status').notNull().default('PENDING'), // PENDING, APPROVED, ATTENDED, MISSED, CANCELLED
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const emergencyAlerts = pgTable('emergency_alerts', {
  id: text('id').primaryKey(),
  requestId: text('requestId').notNull().references(() => bloodRequests.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('ACTIVE'), // ACTIVE, RESOLVED, CANCELLED
  escalationLevel: text('escalationLevel').notNull().default('NORMAL'), // NORMAL, HIGH, CRITICAL
  notifiedDonors: integer('notifiedDonors').notNull().default(0),
  respondedDonors: integer('respondedDonors').notNull().default(0),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolvedAt', { withTimezone: true }),
})

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  adminId: text('adminId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  action: text('action').notNull(),
  affectedRecord: text('affectedRecord'),
  affectedRecordId: text('affectedRecordId'),
  affectedRecordType: text('affectedRecordType'),
  reason: text('reason'),
  metadata: text('metadata'), // JSON
  timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ipAddress'),
})
