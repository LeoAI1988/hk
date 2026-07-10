import { describe, expect, it } from "vitest";
import { isAdminEmail, parseAdminEmails } from "@/lib/admin-auth";

const configured = "owner@example.com,admin@example.com";

describe("admin email allowlist", () => {
  it("allows both configured administrators case-insensitively", () => {
    expect(isAdminEmail("OWNER@example.com", configured)).toBe(true);
    expect(isAdminEmail("admin@example.com", configured)).toBe(true);
  });

  it("rejects unlisted accounts", () => {
    expect(isAdminEmail("visitor@example.com", configured)).toBe(false);
  });

  it("ignores whitespace and empty entries", () => {
    expect(parseAdminEmails(" a@example.com, ,b@example.com ")).toEqual(["a@example.com", "b@example.com"]);
  });
});
