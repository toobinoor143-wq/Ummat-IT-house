# Ummat IT House API

Express and MongoDB REST API for the separate Next.js frontend. Local MongoDB is the default; no database password, JWT secret, or payment credentials are committed.

## Local setup

1. Install and start MongoDB Community Server. MongoDB Compass is the database viewer; connect it to `mongodb://127.0.0.1:27017`.
2. From this directory, install packages with `npm install`.
3. Copy `.env.example` to `.env`, then set `JWT_SECRET` to a random secret with at least 32 characters. Keep `.env` private.
4. Start the API with `npm run dev` or `npm start`. It listens on port 5000 by default and uses database `ummat_it_house`.
5. Check `GET http://localhost:5000/api/health`. Collections appear in Compass as data is first written by the API.
6. Create the first administrator from a trusted local terminal: set `ADMIN_EMAIL` and run `npm run admin:create`. A new account gets a generated password printed once; save it safely. If the email already exists, the command only grants the admin role and keeps the current password.
7. Run the frontend separately from `../frontend` using its own `npm run dev`. The frontend API base URL is `NEXT_PUBLIC_API_URL=http://localhost:5000/api` (the frontend integration step will add the environment-file support).

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | HTTP port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017` | MongoDB server URI; Compass can use the same local URI |
| `DB_NAME` | `ummat_it_house` | Database name |
| `JWT_SECRET` | none | Random secret, 32 or more characters |
| `JWT_EXPIRES_IN` | `7d` | JWT lifetime |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed frontend origins |
| `ORDER_SHIPPING_FEE` | `250` | Shipping fee in the order currency |
| `ADMIN_EMAIL`, `ADMIN_NAME` | none / `Site Administrator` | Inputs for the one-time admin setup command |

For deployment, configure all values in the host's secret/environment settings, use a managed MongoDB URI with TLS and network access rules, set exact production CORS origins, use HTTPS, and configure backups/monitoring. Do not deploy the example JWT secret. No email or payment provider is configured. Password reset tokens are returned only outside production for local development; production returns a generic response until email delivery is configured. Card orders remain unpaid and no card data is collected or stored.

## Authentication and access

Send `Authorization: Bearer <token>` for protected endpoints. Public registration accepts only `student` or `customer`; it cannot create administrators. Admin role is granted through the local setup command or by an existing administrator. Logout is stateless: clients must discard their token. Password reset tokens expire after 15 minutes and are single-use.

## API endpoints

`{id}` may be a MongoDB ObjectId. Most collection responses use `{ resource: ... }`; paginated lists also return `pagination`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/` | Public | API status |
| GET | `/api/health` | Public | API and database connection state |
| POST | `/api/auth/register` | Public | Register `{name,email,password,phone?,role?}` |
| POST | `/api/auth/login` | Public | Login `{email,password}` |
| POST | `/api/auth/logout` | Signed in | Stateless logout notice; discard client token |
| POST | `/api/auth/forgot-password` | Public | Request a password reset token |
| POST | `/api/auth/reset-password` | Public | Reset `{token,password}` |
| GET/PATCH | `/api/auth/profile` | Signed in | Read/update name and phone |
| GET | `/api/courses` | Public | Published courses; supports `search`, `category`, `level`, `page`, `limit` |
| GET | `/api/courses/:id` | Public | Published course by id or slug |
| GET | `/api/courses/admin/all` | Admin | All courses, including unpublished |
| POST | `/api/courses` | Admin | Create course |
| PATCH/DELETE | `/api/courses/:id` | Admin | Update or delete course; referenced courses must be deactivated instead |
| POST | `/api/enrollments` | Student | Enroll `{courseId}` |
| GET | `/api/enrollments/mine` | Signed in | Current user's enrollments |
| GET | `/api/enrollments/dashboard` | Signed in | Student, enrollments, lessons available, scheduled classes |
| POST | `/api/enrollments/:id/lessons/:lessonId/complete` | Enrolled student | Record lesson completion and update progress |
| GET | `/api/enrollments` | Admin | All enrollments |
| PATCH | `/api/enrollments/:id` | Admin | Change enrollment status/progress |
| GET | `/api/lessons/course/:courseId` | Approved student or admin | Course lessons |
| POST | `/api/lessons` | Admin | Create lesson with `courseId` |
| PATCH/DELETE | `/api/lessons/:id` | Admin | Update/delete lesson |
| GET | `/api/products` | Public | Available products; supports `search`, `category`, `sort=price_asc\|price_desc\|name\|newest`, `page`, `limit` |
| GET | `/api/products/:id` | Public | Product by id or slug |
| GET | `/api/products/admin/all` | Admin | All products |
| POST | `/api/products` | Admin | Create product |
| PATCH | `/api/products/:id` | Admin | Update product |
| PATCH | `/api/products/:id/stock` | Admin | Set `{stockQuantity}` |
| DELETE | `/api/products/:id` | Admin | Delete product |
| GET | `/api/cart` | Signed in | Read cart and subtotal |
| POST | `/api/cart/items` | Signed in | Add `{productId,quantity}` |
| PATCH | `/api/cart/items/:productId` | Signed in | Set `{quantity}`; zero removes |
| DELETE | `/api/cart/items/:productId` | Signed in | Remove item |
| POST | `/api/orders` | Public or signed in | Place order from product IDs/quantities and delivery details; server checks stock/prices |
| GET | `/api/orders/mine` | Signed in | Current user's orders |
| GET | `/api/orders/mine/:id` | Signed in | Own order detail |
| GET | `/api/orders/admin/all` | Admin | All orders |
| GET/PATCH | `/api/orders/admin/:id` | Admin | Read/update order and payment states; `paymentVerified:true` is required to mark paid |
| POST | `/api/contact` | Public | Save `{name,email,subject,message}` inquiry |
| GET | `/api/contact` | Admin | List inquiries |
| PATCH | `/api/contact/:id` | Admin | Set status `new`, `in_progress`, or `resolved` |
| GET | `/api/admin/dashboard` | Admin | Counts for users, students, courses, enrollments, products, orders, inquiries |
| GET | `/api/admin/users` | Admin | List users; filters `role`, `active`, `page`, `limit` |
| PATCH | `/api/admin/users/:id` | Admin | Change `{role,isActive}` |
| GET | `/api/faqs` | Public | Published FAQs |
| GET | `/api/faqs/admin/all` | Admin | All FAQs |
| POST/PATCH/DELETE | `/api/faqs[/:id]` | Admin | Manage FAQs |
| GET | `/api/testimonials` | Public | Published testimonials |
| GET | `/api/testimonials/admin/all` | Admin | All testimonials |
| POST/PATCH/DELETE | `/api/testimonials[/:id]` | Admin | Manage testimonials |

## Postman

Import `postman/Ummat IT House.postman_collection.json`, set `baseUrl` to `http://localhost:5000`, and run the health request first. The collection keeps auth and created document IDs in variables for chained requests. Create an admin using the local command before running admin-only requests. For order requests, create a product first and use its saved `productId`; do not expect card payment success without a configured provider. The collection exercises real requests and does not mock responses.

## Islamic Studies

Islamic Studies belongs to [Quran Coaching](https://qurancoaching.com/). The frontend should keep those navigation links opening that site in a new tab; no Quran learning, registration, payment, or teacher APIs are provided here.
