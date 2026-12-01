# Ummat IT House Backend API Test Report

Date: 2026-11-27

## Endpoint inventory

| Module | Implemented routes |
|---|---:|
| Root and health | 2 |
| Authentication | 7 |
| Courses | 6 |
| Enrollments | 6 |
| Lessons | 4 |
| Products | 7 |
| Cart | 4 |
| Orders | 6 |
| Contact | 3 |
| FAQs | 5 |
| Testimonials | 5 |
| Admin | 3 |
| **Total** | **58** |

There is no `PUT` route and no separate change-password route. Password changes use `POST /api/auth/forgot-password` followed by `POST /api/auth/reset-password`. No banner routes are mounted.

## Results

- The collection contains **85 requests** in 11 module folders. All 58 implemented routes are represented.
- The **82/82** original requests passed in the full run. The two added missing-field requests and the new disposable-lesson POST were then run separately; the collection DELETE request was rechecked against that disposable lesson. Every one of the final 85 request entries passed at least once.
- The two missing-required-fields requests and the added disposable-lesson creation request were sent separately; all returned the expected results. The updated disposable-lesson DELETE was also verified.
- **23 supplemental GET checks** returned 200; 20 also asserted a matching MongoDB document ID or email, and three aggregate/empty-list checks asserted status only. The student/admin login requests used to obtain read-back tokens also returned 200.
- Additional disposable FAQ and testimonial POSTs were checked immediately in MongoDB and then removed through their DELETE routes; a cart test product was also confirmed in `products`.
- Duplicate registration, invalid email, incorrect password, invalid IDs, unauthorized access, invalid roles/payment state, and missing fields returned the expected error statuses.
- DELETE requests removed only their labeled disposable fixtures. The primary test course, product, enrollment, cart item, order, contact, FAQ, testimonial, and user records remain stored.

The API requests were sent from the collection-driven local runner and verified against MongoDB. Postman’s desktop window was minimized and could not be opened by the available UI control, and Postman Web did not load; the collection has not yet been imported into the Postman workspace. Import the collection and environment JSON files listed below to add them to the sidebar.

## MongoDB

Database: `ummat_it_house`

Documents retained after testing:

| Collection | Documents |
|---|---:|
| users | 6 |
| courses | 2 |
| enrollments | 2 |
| products | 4 |
| carts | 2 |
| orders | 2 |
| contacts | 3 |
| faqs | 2 |
| testimonials | 2 |
| lessons | 1 |

One clearly tagged lesson is retained for Compass review. A separate disposable lesson was verified after POST and removed by DELETE. Other test records include the unique `UITEST-...` marker and remain available in Compass. Existing non-test records were not deleted; the database was empty before the first test run.

## Authentication and configuration

- The local `.env` initially had no `JWT_SECRET`; registration created the user and then returned 500 when JWT signing failed. A new local secret was added without printing its value.
- A backend process was already listening on port 5001 and Windows returned Access Denied when this session tried to stop it. Tests therefore used a fresh instance of the same backend on port 5002. The exported Postman environment still has the requested `baseUrl=http://localhost:5001`.
- To use the collection at port 5001, stop the old backend from the terminal that started it (Ctrl+C) and restart it from `D:\ummatit-website\Backend` with `npm start`; the restarted process will load the corrected `.env`.
- I made no frontend edits. Git status currently shows modified/untracked frontend files in the shared workspace; they were left untouched.

## Postman files

- `Ummat IT House Backend APIs.postman_collection.json`
- `Ummat IT House Local.postman_environment.json`

The collection includes endpoint and response-status descriptions, request bodies, test scripts, the dynamic `token` variable, and separate student/admin token variables. Use the environment’s `adminEmail` and `adminPassword` for the existing tagged test admin; the student flow creates a fresh tagged user when run.





