// node --test tests/product.test.js
const { test } = require("node:test"), eq = require("node:assert").strict.equal, assert = require("node:assert");
const { parse, cleanUrl, isPublic } = require("../api/product.js");
const U = "https://www.shop.com/products/x", P = (b, h = "") => parse(`<html><head><title>Item | Shop</title>${h}</head><body>${b}</body></html>`, U);
const LD = o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;

const OG = '<meta property="og:type" content="product"><meta property="og:site_name" content="Acme | We Do Gym">';

test("structured data: name, brand, image, material and weight", () => {
  const r = P("", LD({ "@graph": [{ "@type": "Product", name: "Tee &amp; Co", brand: { name: "Acme" }, image: ["/a.jpg"], material: "100% Cotton", weight: { value: "0.18", unitCode: "KGM" } }] }));
  assert.deepEqual(r, { url: U, name: "Tee & Co", brand: "Acme", material: "100% Cotton", weight: 180, per: "each", img: "https://www.shop.com/a.jpg" });
});
test("cloth mixes as real shops write them", () => {
  eq(P("<p>Main: 100% Polyester. Side Panels: 88% Polyester, 12% Elastane</p>").material, "100% polyester");
  eq(P("<p>Fabric composition: 88% polyester 12 % elastane</p>").material, "88% polyester, 12% elastane");
  eq(P("<ul><li>Bottom Waistband: 89% polyester, 11% elastane</li><li>Shell: 87% polyester, 13% elastane</li><li>Pocket Bag: 100% polyester</li></ul>").material, "87% polyester, 13% elastane");
  eq(P("<p>Made with at least 70% recycled materials</p>", OG).material, null);
  eq(P("<p>Polyester 90%, Elastane 10%</p>").material, "90% polyester, 10% elastane");
  eq(P("<p>78% Recycled Polyester / 22% Lycra®</p>").material, "78% recycled polyester, 22% lycra");
});
test("shoes: parts and weight from a spec table", () => {
  const r = P("<table><tr><th>Upper</th><td>Mesh</td></tr><tr><th>Midsole</th><td>Foam</td></tr><tr><th>Outsole</th><td>Rubber</td></tr><tr><th>Weight (Pair)</th><td>1 lb. 10.7 oz.</td></tr></table>");
  eq(r.material, "Upper: Mesh, Midsole: Foam, Outsole: Rubber"); eq(r.weight, 757); eq(r.per, "pair");
});
test("weights", () => {
  eq(P("<p>Weight: 9.2 oz (261 g)</p>").weight, 261); eq(P("<p>Weighs just 9.2 oz</p>").weight, 261);
  eq(P("<dl><dt>Weight</dt><dd>295g</dd></dl>").weight, 295); eq(P("<p>Weight: 0,3 kg</p>").weight, 300);
  for (const no of ["Fabric weight: 180 g", "Weight: 180 g/m²", "Weight: 158 gsm", "Shipping weight: 900 g", "Model weighs 80 kg", "No weight, just freedom. 200 people"]) eq(P(`<p>${no}</p>`, OG).weight, null, no);
});
test("details kept inside a script", () => {
  const r = P(`<script>window.x={"d":"\\u003cp\\u003eWeight: 210 g\\u003c\\/p\\u003e\\n92% Nylon, 8% Spandex"}</script>`);
  eq(r.weight, 210); eq(r.material, "92% nylon, 8% spandex");
});
test("a robot check isn't a product", () => {
  for (const t of ["Access Denied", "Just a moment..."]) assert.throws(() => parse(`<title>${t}</title>`, U), { code: "blocked" });
});
test("a category page isn't a product", () => { assert.throws(() => P("<h1>All shoes</h1>"), { code: "notproduct" }); eq(P("", OG).brand, "Acme"); });
test("only public https links", () => {
  eq(cleanUrl("shop.com/a?utm_source=x&v=2#q").href, "https://shop.com/a?v=2");
  for (const b of ["", "http://127.0.0.1/", "https://[::1]/", "https://localhost/", "https://a.com:8080/", "file:///etc/passwd", "https://u:p@a.com/", "http://2130706433/", "javascript:alert(1)"]) assert.throws(() => cleanUrl(b), { code: "badlink" }, b);
  for (const [ip, f] of [["10.1.1.1", 4], ["169.254.169.254", 4], ["127.0.0.1", 4], ["::1", 6], ["::ffff:10.0.0.1", 6], ["fd00::1", 6], ["fe80::1", 6]]) eq(isPublic(ip, f), false, ip);
  eq(isPublic("151.101.1.1", 4), true); eq(isPublic("2606:4700::1", 6), true);
});
