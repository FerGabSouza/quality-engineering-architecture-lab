@orders
Feature: Checkout through the API
  As a registered customer
  I want to pay for the items in my cart
  So that my order is confirmed and the stock is reserved for me

  Background:
    Given I am authenticated as "standard_user"

  @smoke
  Scenario: Order paid with an approved card is confirmed
    When I order the following items paying with card "4111111111111111":
      | product | quantity |
      | 6       | 2        |
      | 2       | 1        |
    Then the order is confirmed
    And the order totals in cents are:
      | subtotal | discount | shipping | total |
      | 10970    | 0        | 0        | 10970 |

  @regression
  Scenario: Bulk orders of ten or more units get a 5% discount
    When I order the following items paying with card "4111111111111111":
      | product | quantity |
      | 6       | 10       |
    Then the order is confirmed
    And the order totals in cents are:
      | subtotal | discount | shipping | total |
      | 29900    | 1495     | 0        | 28405 |

  @regression @resilience
  Scenario Outline: Payment failure "<case>" is reported and nothing is confirmed
    When I order 1 unit of product 6 paying with card "<card>"
    Then the API answers <status> with problem "<problem>"

    Examples: Declines
      | case               | card             | status | problem          |
      | insufficient funds | 4000000000000002 | 402    | payment-declined |
      | expired card       | 4000000000000069 | 402    | payment-declined |

    Examples: Gateway faults
      | case             | card             | status | problem                     |
      | server error     | 4000000000000500 | 502    | payment-gateway-unavailable |
      | connection reset | 4000000000000341 | 502    | payment-gateway-unavailable |
      | slow response    | 4000000000000119 | 504    | payment-gateway-timeout     |

  @regression
  Scenario: Sold-out products cannot be ordered
    When I order 1 unit of product 8 paying with card "4111111111111111"
    Then the API answers 409 with problem "out-of-stock"
