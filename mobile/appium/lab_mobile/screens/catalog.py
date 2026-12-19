from __future__ import annotations

from appium.webdriver.common.appiumby import AppiumBy

from .base import Screen


class CatalogScreen(Screen):
    ROOT = "products screen"
    ITEM = "store item"
    ITEM_TITLE = "store item text"
    ITEM_PRICE = "store item price"

    def wait_until_loaded(self) -> CatalogScreen:
        self.wait_for(self.ROOT)
        return self

    def titles(self) -> list[str]:
        return [element.text for element in self.all(self.ITEM_TITLE)]

    def open_product(self, index: int = 0) -> None:
        self.all(self.ITEM)[index].click()


class ProductScreen(Screen):
    ROOT = "product screen"
    PRICE = "product price"
    PLUS = "counter plus button"
    AMOUNT = "counter amount"
    ADD_TO_CART = "Add To Cart button"

    def wait_until_loaded(self) -> ProductScreen:
        self.wait_for(self.ROOT)
        return self

    def price(self) -> str:
        return self.wait_for(self.PRICE).text

    def increase_quantity(self, times: int = 1) -> None:
        for _ in range(times):
            self.tap(self.PLUS)

    def add_to_cart(self) -> None:
        self.tap(self.ADD_TO_CART)


class CartBadge(Screen):
    BADGE = "cart badge"

    def count(self) -> int:
        badge = self.wait_for(self.BADGE)
        if self.is_platform("android"):
            # On Android the badge is a view group wrapping a TextView with the number.
            return int(badge.find_element(AppiumBy.CLASS_NAME, "android.widget.TextView").text)
        return int(badge.text)
