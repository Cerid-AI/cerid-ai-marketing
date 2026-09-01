// Copyright (c) 2026 Cerid AI. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

// Round-trips a minted key through an independent decoder and the matching
// public key, so a change to the wire format the Python verifier depends on
// (src/mcp/utils/license.py: struct.pack(">HBBI", ...) + 64-byte signature)
// fails here first.

import assert from "node:assert/strict";
import crypto from "node:crypto";
import { before, describe, it } from "node:test";

import { generateLicenseKey, generateLicenseKeyExpiringOnDay } from "./license.ts";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const DAY = 86400;

function b32decode(s: string): Buffer {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of s) {
    value = (value << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

let publicKey: crypto.KeyObject;

before(() => {
  const { privateKey, publicKey: pub } = crypto.generateKeyPairSync("ed25519");
  const pkcs8 = privateKey.export({ format: "der", type: "pkcs8" }) as Buffer;
  process.env.CERID_LICENSE_PRIVATE_KEY = pkcs8.subarray(pkcs8.length - 32).toString("base64");
  publicKey = pub;
});

function decode(key: string) {
  assert.match(key, /^CERID-PRO-(?:[A-Z2-7]{1,4}-)*[A-Z2-7]{1,4}$/);
  const bytes = b32decode(key.slice("CERID-PRO-".length).replaceAll("-", ""));
  assert.equal(bytes.length, 8 + 64);
  const payload = bytes.subarray(0, 8);
  const sig = bytes.subarray(8);
  assert.ok(crypto.verify(null, payload, publicKey, sig), "signature must verify with the public key");
  return {
    expiryDay: payload.readUInt16BE(0),
    tierByte: payload.readUInt8(2),
    version: payload.readUInt8(3),
    emailFp: payload.subarray(4, 8),
  };
}

describe("license key wire format", () => {
  it("mints a key that decodes to the requested absolute expiry day and tier", () => {
    const day = Math.floor(Date.now() / 1000 / DAY) + 37;
    const d = decode(generateLicenseKeyExpiringOnDay("Buyer@Example.com", "pro", day));
    assert.equal(d.expiryDay, day);
    assert.equal(d.tierByte, 0x01);
    assert.equal(d.version, 0x02);
    const fp = crypto.createHash("sha256").update("buyer@example.com").digest().subarray(0, 4);
    assert.deepEqual(d.emailFp, fp, "email fingerprint is of the lower-cased address");
  });

  it("encodes enterprise as tier byte 0x02 under the same prefix", () => {
    const d = decode(generateLicenseKeyExpiringOnDay("a@b.c", "enterprise", 30000));
    assert.equal(d.tierByte, 0x02);
  });

  it("relative and absolute minting agree on the same day", () => {
    const today = Math.floor(Date.now() / 1000 / DAY);
    const rel = decode(generateLicenseKey("a@b.c", "pro", 10));
    const abs = decode(generateLicenseKeyExpiringOnDay("a@b.c", "pro", today + 10));
    assert.equal(rel.expiryDay, abs.expiryDay);
  });

  it("rejects a non-positive or fractional expiry day", () => {
    for (const bad of [0, -1, 1.5]) {
      assert.throws(() => generateLicenseKeyExpiringOnDay("a@b.c", "pro", bad));
    }
  });

  it("refuses to mint without the signing key", () => {
    const saved = process.env.CERID_LICENSE_PRIVATE_KEY;
    delete process.env.CERID_LICENSE_PRIVATE_KEY;
    try {
      assert.throws(() => generateLicenseKeyExpiringOnDay("a@b.c", "pro", 30000), /not set/);
    } finally {
      process.env.CERID_LICENSE_PRIVATE_KEY = saved;
    }
  });
});
