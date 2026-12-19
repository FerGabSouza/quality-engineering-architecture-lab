"""Device tests for Sauce Labs My Demo App (React Native). Need Appium + emulator/device.

Locators come from the app's source (src/config/translations/en.ts). They have not
been executed in this repository's CI; see docs/test-strategy/mobile-and-nfc.md.
"""

import allure
import pytest

from lab_mobile.screens.catalog import CartBadge, CatalogScreen, ProductScreen

pytestmark = [pytest.mark.device, allure.feature("Mobile catalog")]


def test_catalog_lists_products_with_prices(driver):
    catalog = CatalogScreen(driver).wait_until_loaded()
    titles = catalog.titles()
    assert len(titles) >= 6
    assert all(title.strip() for title in titles)


def test_product_page_shows_the_price_listed_in_the_catalog(driver):
    catalog = CatalogScreen(driver).wait_until_loaded()
    listed_price = catalog.all(CatalogScreen.ITEM_PRICE)[0].text
    catalog.open_product(0)
    assert ProductScreen(driver).wait_until_loaded().price() == listed_price


def test_adding_two_units_updates_the_cart_badge(driver):
    CatalogScreen(driver).wait_until_loaded().open_product(0)
    product = ProductScreen(driver).wait_until_loaded()
    product.increase_quantity()
    product.add_to_cart()
    assert CartBadge(driver).count() == 2
