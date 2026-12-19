@ignore
Feature: Reusable login, called from other features

  Scenario:
    Given url baseUrl
    And path '/auth/token'
    And request { username: '#(username)', password: '#(labPassword)' }
    When method post
    Then status 200
    * def authHeader = { Authorization: '#("Bearer " + response.accessToken)' }
