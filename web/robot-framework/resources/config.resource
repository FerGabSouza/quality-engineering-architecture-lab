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
# Read from the environment like every other credential (GitHub Secrets in CI, vault or .env locally).
${VALID_PASSWORD}   %{THE_INTERNET_PASSWORD}

*** Keywords ***
Open The Internet
    [Arguments]    ${path}=/
    ${options}=    Evaluate    selenium.webdriver.ChromeOptions() if '${BROWSER}' == 'chrome' else selenium.webdriver.FirefoxOptions()    modules=selenium.webdriver
    Call Method    ${options}    add_argument    --headless\=new
    # Chrome's password manager checks typed credentials against breach lists when it has
    # internet access (as on CI runners) and opens a dialog over the page. Not part of the test.
    IF    '${BROWSER}' == 'chrome'
        ${prefs}=    Create Dictionary    credentials_enable_service=${False}
        ...    profile.password_manager_enabled=${False}    profile.password_manager_leak_detection=${False}
        Call Method    ${options}    add_experimental_option    prefs    ${prefs}
        Call Method    ${options}    add_argument    --disable-features\=PasswordLeakDetection,PasswordManagerOnboarding
    END
    IF    '${REMOTE_URL}' == 'None'
        Open Browser    ${BASE_URL}${path}    ${BROWSER}    options=${options}
    ELSE
        Open Browser    ${BASE_URL}${path}    ${BROWSER}    remote_url=${REMOTE_URL}    options=${options}
    END
    Set Window Size    1280    900
