import { describe, expect, it } from "vitest";
import { hashInvitationToken } from "@/lib/security";

describe("invitation token hashing", () => {
  it("does not persist the raw invitation token", () => {
    const raw = "A-very-long-random-invitation-token";
    const hash = hashInvitationToken(raw);
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain(raw);
    expect(hash).toBe(hashInvitationToken(raw));
  });
});
