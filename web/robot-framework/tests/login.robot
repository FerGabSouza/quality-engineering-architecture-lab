*** Settings ***
Documentation       Authentication on The Internet demo app, written with Robot's native
...                 Given/When/Then prefixes. Invalid credentials are data-driven with a template.
Resource            ../resources/pages/login.resource
Suite Setup         Open The Internet    /login
Suite Teardown      Close All Browsers
Test Setup          Delete All Cookies
Test Tags           login

*** Test Cases ***
Valid user reaches the secure area and can sign out
    [Tags]    smoke
    Given the user is on the login page
    When the user signs in with "${VALID_USER}" and "${VALID_PASSWORD}"
    Then the secure area is shown
    When the user signs out
    Then the flash message contains "You logged out of the secure area!"

Invalid credentials are rejected
    [Tags]    regression    negative
    [Template]    Sign-in with ${username} and ${password} fails with ${message}
    unknown          ${VALID_PASSWORD}       Your username is invalid!
    ${VALID_USER}    wrong-password          Your password is invalid!
    ${EMPTY}         ${EMPTY}                Your username is invalid!
    TOMSMITH         ${VALID_PASSWORD}       Your username is invalid!

*** Keywords ***
Sign-in with ${username} and ${password} fails with ${message}
    Given the user is on the login page
    When the user signs in with "${username}" and "${password}"
    Then the flash message contains "${message}"
    And Location Should Contain    /login
