# Test data

Shared, versioned datasets consumed by more than one framework. Keeping them here
avoids each suite inventing its own copy of the same business rules.

| File | Consumers | Purpose |
|---|---|---|
| `shop/payment-scenarios.json` | REST Assured, Karate, Playwright API, Robot | Card numbers that drive the WireMock payment gateway and the expected API outcome |
| `shop/invalid-orders.json` | REST Assured, Playwright API | Negative request bodies and the field the API must reject |
| `shop/users.json` | Playwright, Selenium, Karate | Seeded users and their expected login behaviour |
| `restful-booker/bookings.csv` | REST Assured | Data-driven booking creation |

Rules:

- Data that tests mutate is created per test (builders/factories) and never shared.
- Seeded data lives in the system under test (`apps/shop-api/src/db/seed.ts`) and is restored with `POST /__test/reset`.
- Passwords are not stored here. Suites read `LAB_USER_PASSWORD` from the environment.

## Product ownership for state-changing tests

Suites run in parallel against the same environment, so tests that change stock
own a product and nobody else asserts on its stock:

| Product | Owner |
|---|---|
| 3 – Headlamp | REST Assured `OrdersApiTest.decrementsStockOnlyForConfirmedOrders` |
| 5 – Wireless Mouse | Playwright API concurrency test |
| 7 – NTAG215 Sticker Pack | Playwright E2E stock-limit test |
| 8 – Enamel Camping Mug | Seeded with zero stock; read-only |

Other products are only used in ways that tolerate concurrent orders (large stock, no exact stock assertions).
