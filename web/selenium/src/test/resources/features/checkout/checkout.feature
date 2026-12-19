@web @checkout
Feature: Storefront checkout
  Customers sign in, fill their cart and pay. Failures from the payment
  provider must be explained without losing the cart.

  Background:
    Given the customer signs in as "standard_user"

  @smoke
  Scenario: Paying with an approved card confirms the order
    When the customer adds to the cart:
      | product        | quantity |
      | USB-C Cable 2m | 2        |
    Then the cart shows 2 items with subtotal "R$ 59,80"
    When the customer pays with card "4111 1111 1111 1111"
    Then the order is confirmed with total "R$ 69,70" and shipping "R$ 9,90"

  @regression
  Scenario: Orders above R$ 100 ship for free
    When the customer adds to the cart:
      | product                | quantity |
      | Trail Backpack 30L     | 1        |
      | Insulated Bottle 750ml | 1        |
    And the customer pays with card "4111111111111111"
    Then the order is confirmed with total "R$ 239,80" and shipping "Free"

  @regression @resilience
  Scenario Outline: Payment problem "<problem>" keeps the cart
    When the customer adds to the cart:
      | product                | quantity |
      | Insulated Bottle 750ml | 1        |
    And the customer pays with card "<card>"
    Then the checkout shows the message "<message>"
    And the cart still has 1 item

    Examples:
      | problem       | card             | message                                                             |
      | declined      | 4000000000000002 | Your card was declined. Try another card.                           |
      | gateway error | 4000000000000500 | Payments are temporarily unavailable. Please try again.             |
      | timeout       | 4000000000000119 | The payment provider took too long to answer. You were not charged. |
