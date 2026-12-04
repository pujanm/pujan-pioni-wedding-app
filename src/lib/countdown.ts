import { EVENT_TIME_ZONE } from "@/lib/constants";

export type CountdownDisplay = {
  primary: string;
  secondary?: string;
  state: "upcoming" | "live" | "complete";
};

function plural(value: number, unit: string) {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

export function formatWeddingCountdown(startIso: string, endIso: string, now: Date): CountdownDisplay {
  const start = new Date(startIso);
  const end = new Date(endIso);

  if (now >= end) {
    const month = new Intl.DateTimeFormat("en-IN", {
      timeZone: EVENT_TIME_ZONE,
      month: "long",
      year: "numeric",
    }).format(start);
    return { primary: "Celebrated with love", secondary: month, state: "complete" };
  }

  if (now >= start) {
    return { primary: "The celebrations are underway", state: "live" };
  }

  const remainingMinutes = Math.max(1, Math.floor((start.getTime() - now.getTime()) / 60_000));
  const days = Math.floor(remainingMinutes / (24 * 60));
  const hours = Math.floor((remainingMinutes % (24 * 60)) / 60);
  const minutes = remainingMinutes % 60;

  if (days > 7) {
    return {
      primary: `${Math.ceil(remainingMinutes / (24 * 60))} DAYS TO GO`,
      secondary: "Until the wedding ceremony",
      state: "upcoming",
    };
  }

  if (days > 0) {
    return {
      primary: `${plural(days, "day")} · ${plural(hours, "hour")} to go`,
      secondary: "Until the wedding ceremony",
      state: "upcoming",
    };
  }

  if (hours > 0) {
    return {
      primary: `${plural(hours, "hour")} · ${plural(minutes, "minute")} to go`,
      secondary: "Until the wedding ceremony",
      state: "upcoming",
    };
  }

  return {
    primary: `${plural(minutes, "minute")} to go`,
    secondary: "Until the wedding ceremony",
    state: "upcoming",
  };
}
