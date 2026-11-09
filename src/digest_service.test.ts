import assert from "node:assert/strict";
import { buildDigest } from "./digest_service.ts";

const actual = buildDigest({ sellerAssets: ["catalog refresh"], buyerUpdates: ["saved search"], orderHandoff: { orderId: "o-7", destination: "fulfillment" } });
assert.equal(actual, "Seller assets: catalog refresh\nBuyer updates: saved search\nOrder handoff o-7 -> fulfillment");
console.log("digest decision test passed");
