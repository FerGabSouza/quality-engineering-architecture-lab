# Traceable behaviour specification. Not executed by Cucumber: each scenario maps to a
# k6 profile, a JMeter plan or a Locust shape, and its thresholds are the quality gates.
@performance
Feature: Checkout performance on the local reference environment
  Limits apply to the docker compose stack on a 4-vCPU runner. They are a regression
  baseline for this lab, not a statement about production capacity.

  Background:
    Given the shop API runs from docker compose with seeded data
    And stock for the purchasable products is provisioned before the run
    And 80% of iterations browse the catalog and 20% place an order

  @k6 @profile-smoke @ci
  Scenario: Smoke - the journey works under minimal load
    When 5 iterations per second run for 30 seconds
    Then fewer than 1% of requests fail
    And the 95th percentile of "GET /products" is below 300 ms
    And the 95th percentile of "POST /orders" is below 800 ms

  @k6 @profile-load @jmeter @locust
  Scenario: Load - expected peak traffic is sustained
    When traffic ramps to 30 iterations per second and holds for 2 minutes
    Then fewer than 1% of requests fail
    And the 99th percentile of "POST /orders" is below 2000 ms
    And fewer than 10 iterations are dropped

  @k6 @profile-stress
  Scenario: Stress - the breaking point is found without errors
    When traffic steps up to 200 iterations per second
    Then fewer than 1% of requests fail
    And the run aborts as soon as the error budget is exceeded

  @k6 @profile-spike
  Scenario: Spike - the API recovers after a sudden burst
    When traffic jumps from 5 to 250 iterations per second for 30 seconds
    Then fewer than 1% of requests fail
    And latency returns to the smoke baseline after the burst

  @k6 @profile-soak
  Scenario: Soak - no degradation over a long run
    When 20 iterations per second run for 30 minutes
    Then fewer than 1% of requests fail
    And the 95th percentile does not drift above the load scenario limits
