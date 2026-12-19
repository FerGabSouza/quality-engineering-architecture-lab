*** Settings ***
Documentation       Pages whose content changes after load: the suite relies on explicit
...                 waits only, so it stays stable without sleeps or retries.
Resource            ../resources/config.resource
Suite Setup         Open The Internet
Suite Teardown      Close All Browsers
Test Tags           regression

*** Test Cases ***
Element rendered after loading appears without fixed sleeps
    Go To    ${BASE_URL}/dynamic_loading/2
    Click Button    css:#start button
    Wait Until Element Is Visible    id:finish    timeout=15s
    Element Text Should Be    css:#finish h4    Hello World!

Checkboxes can be toggled independently
    Go To    ${BASE_URL}/checkboxes
    ${boxes}=    Get WebElements    css:#checkboxes input
    Length Should Be    ${boxes}    2
    Select Checkbox    ${boxes}[0]
    Unselect Checkbox    ${boxes}[1]
    Checkbox Should Be Selected    ${boxes}[0]
    Checkbox Should Not Be Selected    ${boxes}[1]

Dropdown selection is reflected in the selected value
    [Template]    Selecting option ${label} yields value ${value}
    Option 1    1
    Option 2    2

Elements added and removed dynamically are counted correctly
    Go To    ${BASE_URL}/add_remove_elements/
    FOR    ${i}    IN RANGE    3
        Click Button    Add Element
    END
    Page Should Contain Element    css:#elements .added-manually    limit=3
    Click Button    css:#elements .added-manually
    Page Should Contain Element    css:#elements .added-manually    limit=2

*** Keywords ***
Selecting option ${label} yields value ${value}
    Go To    ${BASE_URL}/dropdown
    Select From List By Label    id:dropdown    ${label}
    List Selection Should Be    id:dropdown    ${value}
