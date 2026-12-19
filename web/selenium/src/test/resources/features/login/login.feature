@web @login
Feature: Sign in

  @regression
  Scenario: A locked-out user is told why sign-in failed
    When "locked_out_user" tries to sign in
    Then the login form shows the message "This user has been locked out."
