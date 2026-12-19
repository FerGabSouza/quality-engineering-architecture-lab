@orders
Feature: Orders API

  Background:
    * url baseUrl
    * def login = callonce read('classpath:common/auth.feature') { username: 'standard_user' }
    # configure (not the headers keyword) so the token applies to every request in the scenario
    * configure headers = login.authHeader
    * def schemas = call read('classpath:common/schemas.js')

  @smoke
  Scenario: Place an order and follow it through the asynchronous audit trail
    Given path '/orders'
    And request { items: [{ productId: 6, quantity: 1 }], payment: { cardNumber: '4111111111111111' } }
    When method post
    Then status 201
    And match response contains { status: 'CONFIRMED', customer: 'standard_user', totalCents: 3980 }
    And match responseHeaders['location'][0] == '/orders/' + response.id
    * def orderId = response.id

    # Events are written by the worker after RabbitMQ delivery; retry instead of sleeping.
    * configure retry = { count: 20, interval: 250 }
    Given path '/orders', orderId, 'events'
    And retry until response.items.length == 2
    When method get
    Then status 200
    And match response.items[*].type contains only ['ORDER_CONFIRMED', 'CUSTOMER_NOTIFIED']

  Scenario Outline: payment scenario "<name>"
    Given path '/orders'
    And request { items: [{ productId: 6, quantity: 1 }], payment: { cardNumber: '#(cardNumber)' } }
    When method post
    Then match responseStatus == expectedStatus
    And if (problemType) karate.match('response', schemas.problem)
    And if (problemType) karate.match('response.type', 'https://lab.local/problems/' + problemType)

    Examples:
      | read('file:../../test-data/shop/payment-scenarios.json') |

  Scenario: Orders cannot be read without a token
    * configure headers = null
    Given path '/orders', '00000000-0000-4000-8000-000000000000'
    When method get
    Then status 401
    And match response == schemas.problem
