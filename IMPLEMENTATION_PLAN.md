# Ummat IT House backend implementation plan

## Project inspection

- The repository root contains separate `frontend/` and `backend/` folders. The frontend is a Next.js 15 / React 19 application; the backend is a CommonJS Express 5 application.
- Backend files already present: `index.js`, `config/database.js`, and a `/api/health` route/controller. Express, Mongoose, bcryptjs, jsonwebtoken, cors, dotenv, and nodemon are installed. The backend `.env` is present but was not opened or copied.
- Frontend routes/components include signup, login, forgot password, profile, courses and course detail, enrollment, shop and product details, cart, checkout, orders/order confirmation, contact, and FAQs. Signup/login currently show disconnected-service messages; contact currently opens a mail client; course/shop data and cart are client-side; checkout clears the local cart and displays success without creating an order. No admin dashboard or student dashboard route was found in the inspected app tree.
- Navbar Islamic Studies navigation already points to `https://qurancoaching.com/` and opens a new tab. Preserve that external ownership and avoid building Quran management features.
- The only required frontend integration changes are to replace those client-only submit/data paths with calls to the backend, retain existing components/styles, and use the API base URL from frontend environment configuration. These changes are deferred until the backend contracts exist and are reviewed against each form.

## Phased implementation

1. **Server and database foundation (current phase):** provide a reusable Express app, startup/shutdown handling, local MongoDB defaults documented through environment variables, a clear health endpoint, configurable CORS, JSON parsing limits, and centralized error handling. Keep `index.js` as a compatibility entry point. Add an `.env.example` with placeholders only.
2. **Shared security and data conventions:** validation/error response conventions, JWT generation and verification, role checks, and safe user serialization.
3. **Authentication and account flows:** user model, registration/login/logout, profile, and secure reset-token endpoints. Password reset will be token issuance only until a mail provider is configured; no email delivery will be claimed.
4. **IT courses and enrollment:** course CRUD/publication, catalog search/filter/details, enrollment creation and administration, and student enrollment views.
5. **Lessons and student learning:** lesson CRUD, enrollment-protected access, progress tracking, and dashboard data.
6. **Islamic shop and cart:** product CRUD/search/filter/sort/stock and a server-validated cart/order input model. Do not trust client-supplied prices or stock.
7. **Orders and payment states:** order creation, customer order views, admin status management, and configurable payment-provider boundary. No card data storage and no simulated successful card payments. Cash on delivery may use an explicit pending/awaiting collection state.
8. **Contact, FAQs, testimonials, and admin reporting:** validated contact submissions, admin status management/content CRUD, and dashboard statistics.
9. **Frontend API integration:** connect existing forms and pages incrementally while preserving layout/styles; add admin/student pages only if required by an agreed frontend scope. Keep all Islamic Studies links pointed to Quran Coaching in a new tab.
10. **Verification and handoff:** exercise endpoints with Postman (or equivalent HTTP requests), verify authorization, validation, database behavior, and document endpoint list, local run instructions, Compass connection, and deployment configuration.

## Initial API surface (to refine with models)

- `GET /api/health`
- `/api/auth`: register, login, logout, forgot-password, reset-password, profile read/update
- `/api/courses`: published listing/search/filter, detail, admin create/update/delete/publish
- `/api/enrollments`: create, mine, status, admin list/update
- `/api/lessons`: enrolled-student course lesson listing/detail, admin CRUD
- `/api/products`: listing/search/filter/sort/detail, admin CRUD and stock management
- `/api/cart`: authenticated cart read/add/update/remove (or a session strategy selected before integration)
- `/api/orders`: checkout/create, mine/list/detail, admin list/status/payment updates
- `/api/contact`: public submission; admin list/detail/status updates
- `/api/admin`: dashboard statistics and user/student management
- `/api/faqs` and `/api/testimonials`: public reads and admin management

## Implementation status

- Backend phases 1–8 are implemented in this workspace. The Postman collection and API/run instructions are included.
- Local HTTP smoke checks, input rejection checks, authorization checks, JavaScript syntax checks, and collection JSON parsing pass.
- Database-backed endpoint checks are blocked because MongoDB is not installed/running in this environment (`127.0.0.1:27017` refused the connection; `mongod` is not available). Start MongoDB locally before running the database requests in Postman.
- Frontend integration: a shared API helper and signup, login, contact, and checkout API calls are now connected. The production build passes. Course/shop catalog data, lesson/enrollment UI, profile/orders dashboards, password reset UI, and an admin dashboard still need integration; no admin dashboard route exists in the current frontend.

No real credentials, seed data, fake API responses, or payment integrations were added.
