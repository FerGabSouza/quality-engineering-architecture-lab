*** Settings ***
Documentation       Page keywords for /login. Locators stay here so test files read as behaviour.
Resource            ../config.resource

*** Variables ***
${USERNAME_FIELD}    id:username
${PASSWORD_FIELD}    id:password
${SUBMIT}            css:button[type='submit']
${FLASH}             id:flash
${LOGOUT}            css:a[href='/logout']

*** Keywords ***
the user is on the login page
    Go To    ${BASE_URL}/login
    Wait Until Element Is Visible    ${USERNAME_FIELD}

the user signs in with "${username}" and "${password}"
    Input Text        ${USERNAME_FIELD}    ${username}
    Input Password    ${PASSWORD_FIELD}    ${password}
    Click Button      ${SUBMIT}

the secure area is shown
    Wait Until Location Contains    /secure
    Element Should Contain    ${FLASH}    You logged into a secure area!

the user signs out
    Click Element    ${LOGOUT}

the flash message contains "${text}"
    Wait Until Element Contains    ${FLASH}    ${text}
