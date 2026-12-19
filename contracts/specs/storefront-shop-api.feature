# Traceability for the consumer-driven contract. Each scenario corresponds to one Pact
# interaction in tests/pact/consumer/storefront.consumer.test.ts; provider states are
# implemented in tests/pact/provider/shop-api.provider.test.ts.
@contract @pact
Feature: Storefront relies on the shop API

  Scenario: Sign in returns a token the storefront can reuse
    When the storefront posts valid credentials to /auth/token
    Then it receives an access token and its lifetime in seconds

  Scenario: Locked-out users get a typed problem
    When the storefront signs in as "locked_out_user"
    Then it receives 403 with an application/problem+json body of type "user-locked-out"

  Scenario: Catalog filtered by category
    Given the catalog is seeded
    When the storefront lists products in category "outdoor"
    Then each item has id, sku, name, category, priceCents and stock

  Scenario Outline: Checkout outcomes the storefront must handle
    Given the customer is authenticated
    When the storefront places an order <case>
    Then it receives <status> <body>

    Examples:
      | case                         | status | body                                     |
      | paid with an approved card   | 201    | the order id, status, totals and date    |
      | paid with a declined card    | 402    | a problem of type "payment-declined"     |
      | for a sold-out product       | 409    | a problem of type "out-of-stock"         |
