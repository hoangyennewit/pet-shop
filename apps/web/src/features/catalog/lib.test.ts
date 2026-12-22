import { expect, it } from "vitest";
import { buildShopUrl } from "./lib";

it("buildShopUrl", () => {
  expect(buildShopUrl({})).toBe("/shop");
  expect(buildShopUrl({ species: "dog", category: "thuc-an" })).toBe("/shop/dog/thuc-an");
  expect(buildShopUrl({ category: "do-choi", q: "bóng" })).toBe("/shop?category=do-choi&q=b%C3%B3ng");
  expect(buildShopUrl({ species: "cat", type: "service", sort: "newest" })).toBe("/shop/cat?type=service");
  expect(buildShopUrl({ sort: "price_asc" })).toBe("/shop?sort=price_asc");
});
