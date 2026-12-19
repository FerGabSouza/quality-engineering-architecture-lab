@catalog
Feature: Catalog API

  Background:
    * url baseUrl
    * def schemas = call read('classpath:common/schemas.js')

  @smoke
  Scenario: Every product matches the fuzzy schema
    Given path '/products'
    When method get
    Then status 200
    And match each response.items == schemas.product
    And match response.items == '#[_ >= 8]'

  Scenario Outline: Filter by category <category> returns only that category
    Given path '/products'
    And param category = '<category>'
    When method get
    Then status 200
    And match each response.items[*].category == '<category>'
    And match response.items == '#[<expected>]'

    Examples:
      | category    | expected |
      | outdoor     | 4        |
      | electronics | 4        |

  Scenario: Sold-out products are still listed with zero stock
    Given path '/products/8'
    When method get
    Then status 200
    And match response contains { sku: 'MUG-008', stock: 0 }
