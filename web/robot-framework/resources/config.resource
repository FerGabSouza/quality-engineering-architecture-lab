*** Settings ***
Documentation       Environment configuration. Override on the command line, e.g.
...                 robot --variable BASE_URL:https://the-internet.herokuapp.com --variable REMOTE_URL:None
Library             SeleniumLibrary    timeout=10s    implicit_wait=0s    run_on_failure=Capture Page Screenshot

*** Variables ***
# The Selenium Grid container reaches the local copy of The Internet by its compose service name.
${BASE_URL}         http://the-internet:5000
${BROWSER}          chrome
${REMOTE_URL}       http://localhost:4444
${VALID_USER}       tomsmith
# Published on the demo app's own login page; not a secret.
${VALID_PASSWORD}   SuperSecretPassword!

*** Keywords ***
Open The Internet
    [Arguments]    ${path}=/
    ${options}=    Evaluate    selenium.webdriver.ChromeOptions() if '${BROWSER}' == 'chrome' else selenium.webdriver.FirefoxOptions()    modules=selenium.webdriver
    Call Method    ${options}    add_argument    --headless\=new
    IF    '${REMOTE_URL}' == 'None'
        Open Browser    ${BASE_URL}${path}    ${BROWSER}    options=${options}
    ELSE
        Open Browser    ${BASE_URL}${path}    ${BROWSER}    remote_url=${REMOTE_URL}    options=${options}
    END
    Set Window Size    1280    900
