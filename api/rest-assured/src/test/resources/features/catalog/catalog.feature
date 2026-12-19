@catalog
Feature: Product catalog
  Shoppers browse products without signing in.

  @smoke
  Scenario: Every product in the catalog has a valid price and stock
    When I list all products
    Then every product has a positive price and non-negative stock

  @regression
  Scenario Outline: Filtering by category "<category>"
    When I list products in category "<category>"
    Then I see <count> products
    And all of them belong to "<category>"

    Examples:
      | category    | count |
      | outdoor     | 4     |
      | electronics | 4     |
