import { describe, expect, it } from "vitest";
import { createEventIcs, escapeIcsText, foldIcsLine } from "@/lib/ics";
import { FALLBACK_EVENTS } from "@/lib/constants";

describe("calendar export", () => {
  it("exports event times as unambiguous UTC values", () => {
    const calendar = createEventIcs(FALLBACK_EVENTS[0]);
    expect(calendar).toContain("DTSTART:20270204T030000Z");
    expect(calendar).toContain("DTEND:20270204T060000Z");
  });

  it("escapes reserved ICS text characters", () => {
    expect(escapeIcsText("A, B; C\\D\nE")).toBe("A\\, B\\; C\\\\D\\nE");
  });

  it("folds long content lines at 75 bytes", () => {
    const folded = foldIcsLine(`DESCRIPTION:${"celebration ".repeat(20)}`);
    expect(folded).toContain("\r\n ");
    for (const [index, line] of folded.split("\r\n").entries()) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(index === 0 ? 75 : 75);
    }
  });
});
