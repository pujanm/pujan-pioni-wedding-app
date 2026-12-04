import { describe, expect, it } from "vitest";
import { formatWeddingCountdown } from "@/lib/countdown";

const start = "2027-02-05T12:00:00.000Z";
const end = "2027-02-05T16:00:00.000Z";

describe("wedding countdown", () => {
  it("shows rounded days when the wedding is more than a week away", () => {
    const result = formatWeddingCountdown(start, end, new Date("2027-01-01T12:00:00.000Z"));
    expect(result).toMatchObject({ primary: "35 DAYS TO GO", state: "upcoming" });
  });

  it("shows days and hours during the final week", () => {
    const result = formatWeddingCountdown(start, end, new Date("2027-02-02T06:00:00.000Z"));
    expect(result.primary).toBe("3 days · 6 hours to go");
  });

  it("shows hours and minutes on the wedding day", () => {
    const result = formatWeddingCountdown(start, end, new Date("2027-02-05T09:15:00.000Z"));
    expect(result.primary).toBe("2 hours · 45 minutes to go");
  });

  it("shows the live celebration state", () => {
    expect(formatWeddingCountdown(start, end, new Date("2027-02-05T13:00:00.000Z")).state).toBe("live");
  });

  it("shows the completed celebration state", () => {
    const result = formatWeddingCountdown(start, end, new Date("2027-02-06T00:00:00.000Z"));
    expect(result).toMatchObject({ primary: "Celebrated with love", secondary: "February 2027", state: "complete" });
  });
});
