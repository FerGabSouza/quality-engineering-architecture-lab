@auth
Feature: Authentication driven by the shared user dataset

  Background:
    * url baseUrl
    * def schemas = call read('classpath:common/schemas.js')

  Scenario Outline: login as <username>
    Given path '/auth/token'
    And request { username: '<username>', password: '#(labPassword)' }
    When method post
    * def expectedStatus = canLogin ? 200 : status
    Then match responseStatus == expectedStatus
    And if (canLogin) karate.match('response.accessToken', '#string')
    And if (!canLogin) karate.match('response', schemas.problem)
    And if (!canLogin) karate.match('response.type', 'https://lab.local/problems/' + problemType)

    Examples:
      | read('file:../../test-data/shop/users.json') |
