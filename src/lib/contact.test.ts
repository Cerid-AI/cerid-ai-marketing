import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { HELLO_EMAIL, SECURITY_EMAIL } from "./contact.ts"

// The Namecheap forwarder accepts these two and rejects support@, privacy@,
// and contact@. A page that names a rejected address drops the mail.
describe("public mailboxes", () => {
  it("publishes the addresses the forwarder accepts", () => {
    assert.equal(HELLO_EMAIL, "hello@cerid.ai")
    assert.equal(SECURITY_EMAIL, "security@cerid.ai")
  })
})
