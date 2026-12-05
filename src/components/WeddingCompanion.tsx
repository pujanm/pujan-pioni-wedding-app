"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { HOSPITALITY_CONTACTS, VENUE } from "@/lib/constants";
import { formatWeddingCountdown } from "@/lib/countdown";
import { MandirGuide } from "@/components/MandirGuide";
import { formatEventDate, formatEventTime } from "@/lib/date";
import { downloadEventIcs } from "@/lib/ics";
import type { WeddingEvent } from "@/types";

type Tab = "schedule" | "travel" | "mandir" | "rsvp";
type InviteState = "none" | "checking" | "valid" | "invalid" | "unavailable";

const TAB_ITEMS: ReadonlyArray<readonly [Tab, string, string]> = [
  ["schedule", "Schedule", "◷"],
  ["travel", "Travel", "⌖"],
  ["mandir", "Mandir", "✦"],
  ["rsvp", "RSVP", "✓"],
];

type WeddingCompanionProps = {
  initialEvents: WeddingEvent[];
  backendConfigured: boolean;
};

type SavedRsvp = {
  id: string;
  status: "attending" | "declined";
  guestCount: number;
  eventIds: string[];
  guestName: string;
  phone: string;
  notes: string;
  shareBlessing: boolean;
  savedAt: string;
};

type PublicBlessing = {
  id: string;
  guestName: string;
  message: string;
  updatedAt: string;
};

function dateKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || "Something went wrong. Please try again.");
  return payload;
}

export function WeddingCompanion({ initialEvents, backendConfigured }: WeddingCompanionProps) {
  const navRef = useRef<HTMLElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>("schedule");
  const [events, setEvents] = useState(initialEvents);
  const [clock, setClock] = useState<number | null>(null);
  const [activeDate, setActiveDate] = useState("all");
  const [inviteToken, setInviteToken] = useState("");
  const [inviteState, setInviteState] = useState<InviteState>("none");
  const [guestName, setGuestName] = useState("");
  const [maxPartySize, setMaxPartySize] = useState(30);

  const [rsvpStatus, setRsvpStatus] = useState<"attending" | "declined">("attending");
  const [selectedEventIds, setSelectedEventIds] = useState(() => initialEvents.map((event) => event.id));
  const [rsvpError, setRsvpError] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [editingRsvp, setEditingRsvp] = useState(false);
  const [confirmation, setConfirmation] = useState<SavedRsvp | null>(null);
  const [blessings, setBlessings] = useState<PublicBlessing[]>([]);
  const [blessingsLoading, setBlessingsLoading] = useState(false);
  const [blessingsHasMore, setBlessingsHasMore] = useState(false);

  const guestFeaturesAvailable = inviteState === "valid" || !backendConfigured;

  const eventDates = useMemo(() => {
    const unique = new Map<string, string>();
    events.forEach((event) => unique.set(dateKey(event.startsAt), formatEventDate(event.startsAt)));
    return Array.from(unique.entries());
  }, [events]);

  const visibleEvents = useMemo(
    () => (activeDate === "all" ? events : events.filter((event) => dateKey(event.startsAt) === activeDate)),
    [activeDate, events],
  );

  const weddingEvent = useMemo(
    () => events.find((event) => event.slug === "wedding-ceremony"),
    [events],
  );
  const countdown = useMemo(
    () => weddingEvent && clock !== null
      ? formatWeddingCountdown(weddingEvent.startsAt, weddingEvent.endsAt, new Date(clock))
      : null,
    [clock, weddingEvent],
  );

  useEffect(() => {
    const tick = () => setClock(Date.now());
    const initialTick = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryToken = params.get("invite") ?? "";
    const personalization = (params.get("to") ?? "").trim();
    const storedToken = sessionStorage.getItem("wedding-invite-token") ?? "";
    const token = queryToken || storedToken;

    // URL and session storage are external state initialized after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (personalization) setGuestName(personalization.slice(0, 120));
    if (!token) {
      setInviteState("none");
      return;
    }

    setInviteToken(token);
    sessionStorage.setItem("wedding-invite-token", token);
    if (queryToken) {
      params.delete("invite");
      const query = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }

    if (!backendConfigured) {
      setInviteState("unavailable");
      return;
    }

    setInviteState("checking");
    fetch(`/api/invite?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then((response) => readJson<{ invitation: { guestName: string; maxPartySize: number } }>(response))
      .then(({ invitation }) => {
        setGuestName(invitation.guestName);
        setMaxPartySize(invitation.maxPartySize);
        setInviteState("valid");

        void fetch("/api/rsvp", {
          cache: "no-store",
          headers: { "x-invite-token": token },
        })
          .then((response) => readJson<{
            rsvp: null | {
              confirmationId: string;
              guestName: string;
              phone: string;
              status: "attending" | "declined";
              guestCount: number;
              eventIds: string[];
              notes: string;
              shareBlessing: boolean;
              savedAt: string;
            }
          }>(response))
          .then(({ rsvp }) => {
            if (!rsvp) return;
            setGuestName(rsvp.guestName);
            setRsvpStatus(rsvp.status);
            setSelectedEventIds(rsvp.eventIds);
            setConfirmation({
              id: rsvp.confirmationId,
              guestName: rsvp.guestName,
              phone: rsvp.phone,
              status: rsvp.status,
              guestCount: rsvp.guestCount,
              eventIds: rsvp.eventIds,
              notes: rsvp.notes,
              shareBlessing: rsvp.shareBlessing,
              savedAt: rsvp.savedAt,
            });
            setEditingRsvp(false);
          })
          .catch((error) => {
            setRsvpError(error instanceof Error ? error.message : "Unable to load the saved RSVP.");
          });
      })
      .catch(() => {
        sessionStorage.removeItem("wedding-invite-token");
        setInviteToken("");
        setInviteState("invalid");
      });
  }, [backendConfigured]);

  useEffect(() => {
    if (!backendConfigured) return;
    const refresh = () => {
      fetch("/api/events", { cache: "no-store" })
        .then((response) => readJson<{ events: WeddingEvent[] }>(response))
        .then(({ events: updated }) => setEvents(updated))
        .catch(() => undefined);
    };
    const timer = window.setInterval(refresh, 60_000);
    const onVisibility = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [backendConfigured]);

  useEffect(() => {
    fetch("/api/blessings?limit=12&offset=0", { cache: "no-store" })
      .then((response) => readJson<{ blessings: PublicBlessing[]; hasMore: boolean }>(response))
      .then(({ blessings: approved, hasMore }) => {
        setBlessings(approved);
        setBlessingsHasMore(hasMore);
      })
      .catch(() => undefined);
  }, []);

  async function loadMoreBlessings() {
    if (blessingsLoading || !blessingsHasMore) return;
    setBlessingsLoading(true);
    try {
      const response = await fetch(`/api/blessings?limit=12&offset=${blessings.length}`, { cache: "no-store" });
      const result = await readJson<{ blessings: PublicBlessing[]; hasMore: boolean }>(response);
      setBlessings((current) => {
        const known = new Set(current.map((item) => item.id));
        return [...current, ...result.blessings.filter((item) => !known.has(item.id))];
      });
      setBlessingsHasMore(result.hasMore);
    } catch {
      setBlessingsHasMore(false);
    } finally {
      setBlessingsLoading(false);
    }
  }

  function switchTab(tab: Tab) {
    setActiveTab(tab);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const panel = document.getElementById(`panel-${tab}`);
        if (!panel) return;
        const navHeight = navRef.current?.offsetHeight ?? 0;
        const top = panel.getBoundingClientRect().top + window.scrollY - navHeight - 12;
        const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        window.scrollTo({ top: Math.max(0, top), behavior });
      });
    });
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let targetIndex: number | null = null;
    if (event.key === "ArrowRight") targetIndex = (index + 1) % TAB_ITEMS.length;
    if (event.key === "ArrowLeft") targetIndex = (index - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
    if (event.key === "Home") targetIndex = 0;
    if (event.key === "End") targetIndex = TAB_ITEMS.length - 1;
    if (targetIndex === null) return;

    event.preventDefault();
    const targetTab = TAB_ITEMS[targetIndex][0];
    switchTab(targetTab);
    document.getElementById(`tab-${targetTab}`)?.focus();
  }

  async function submitRsvp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (backendConfigured && !inviteToken) return;
    setRsvpError("");
    setRsvpSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      guestName: String(formData.get("guestName") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      guestCount: Number(formData.get("guestCount") ?? 0),
      status: rsvpStatus,
      eventIds: rsvpStatus === "attending" ? selectedEventIds : [],
      notes: String(formData.get("notes") ?? "").trim(),
      shareBlessing: formData.get("shareBlessing") === "on",
    };

    if (!backendConfigured) {
      setConfirmation({
        id: "local-preview",
        status: rsvpStatus,
        guestCount: rsvpStatus === "attending" ? payload.guestCount : 0,
        eventIds: payload.eventIds,
        guestName: payload.guestName,
        phone: payload.phone,
        notes: payload.notes,
        shareBlessing: payload.shareBlessing && Boolean(payload.notes),
        savedAt: new Date().toISOString(),
      });
      setEditingRsvp(false);
      setRsvpSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-invite-token": inviteToken },
        body: JSON.stringify(payload),
      });
      const result = await readJson<{
        confirmationId: string;
        guestName: string;
        status: "attending" | "declined";
        guestCount: number;
        eventIds: string[];
        savedAt: string;
      }>(response);
      setConfirmation({
        id: result.confirmationId,
        status: result.status,
        guestCount: result.guestCount,
        eventIds: result.eventIds,
        guestName: result.guestName,
        phone: payload.phone,
        notes: payload.notes,
        shareBlessing: payload.shareBlessing && Boolean(payload.notes),
        savedAt: result.savedAt,
      });
      setEditingRsvp(false);
    } catch (error) {
      setRsvpError(error instanceof Error ? error.message : "Unable to save RSVP.");
    } finally {
      setRsvpSubmitting(false);
    }
  }

  const inviteBanner = (() => {
    if (inviteState === "checking") return "Validating your invitation…";
    if (inviteState === "invalid") return "This invitation link is invalid or has been disabled.";
    if (inviteState === "unavailable") return "RSVP will unlock after the backend is configured.";
    if (guestName) return `${guestName}, you are warmly invited to join us in celebrating our wedding.`;
    return "You are warmly invited to join us in celebrating our wedding.";
  })();

  return (
    <main className="app-shell">
      <header className="hero hero-editorial">
        <div className="hero-editorial-grid">
          <div className="hero-content">
            <div className="hero-branding">
              <Image
                className="wedding-logo"
                src="/images/wedding-logo.webp"
                alt=""
                width={720}
                height={720}
                sizes="(max-width: 760px) 150px, 172px"
                priority
              />
              <p className="hero-greeting">Jai Swaminarayan</p>
              <p className="hero-blessing">With the blessings of Akshar Purushottam Maharaj & <br/> H.H. Mahant Swami Maharaj</p>
            </div>
            <h1>Pujan <span>&amp;</span> Pioni</h1>
            <p className="hero-date">February 4–5, 2027 · Sarangpur, Gujarat</p>
            <div className={`wedding-countdown ${countdown ? `countdown-${countdown.state}` : ""}`} aria-label={countdown?.primary}>
              {countdown ? <><strong>{countdown.primary}</strong>{countdown.secondary && <span>{countdown.secondary}</span>}</> : <span aria-hidden="true">&nbsp;</span>}
            </div>
            <div className={`guest-banner ${inviteState === "invalid" ? "guest-banner-error" : ""}`}>
              <span aria-hidden="true" />
              <p>{inviteBanner}</p>
            </div>
            {!backendConfigured && (
              <p className="demo-banner">Preview mode · connect Supabase to enable live updates, invitations, and RSVP.</p>
            )}
          </div>
          <div className="hero-visual">
            <div className="hero-arch">
              <Image
                className="hero-portrait-image"
                src="/images/couple-at-temple.webp"
                alt="Illustration of a bride and groom during a wedding ritual beside a havan in front of a white marble mandir"
                fill
                priority
                sizes="(max-width: 760px) calc(100vw - 48px), 540px"
              />
            </div>
            <span className="hero-ornament hero-ornament-one" aria-hidden="true">✦</span>
            <span className="hero-ornament hero-ornament-two" aria-hidden="true">✦</span>
          </div>
        </div>
      </header>

      <nav ref={navRef} className="tab-navigation" aria-label="Wedding companion sections">
        <div role="tablist" aria-label="Wedding information">
          {TAB_ITEMS.map(([tab, label, icon], index) => (
            <button
              key={tab}
              type="button"
              role="tab"
              tabIndex={activeTab === tab ? 0 : -1}
              aria-selected={activeTab === tab}
              aria-controls={`panel-${tab}`}
              id={`tab-${tab}`}
              className={activeTab === tab ? "active" : ""}
              onClick={() => switchTab(tab)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <span aria-hidden="true" className="tab-icon">{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="content-shell">
        <section
          id="panel-schedule"
          role="tabpanel"
          aria-labelledby="tab-schedule"
          hidden={activeTab !== "schedule"}
          className="panel"
        >
          <div className="section-heading split-heading">
            <div>
              <p className="section-kicker">Your celebration guide</p>
              <h2>Schedule & Dining</h2>
              <p>Live ceremony timings, attire, and sattvik menus.</p>
            </div>
            {backendConfigured && <span className="live-badge"><i /> Live</span>}
          </div>

          <div className="filter-row" role="group" aria-label="Filter schedule by date">
            <button type="button" aria-pressed={activeDate === "all"} className={activeDate === "all" ? "active" : ""} onClick={() => setActiveDate("all")}>All events</button>
            {eventDates.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={activeDate === key} className={activeDate === key ? "active" : ""} onClick={() => setActiveDate(key)}>
                {label.replace(/, 2027$/, "")}
              </button>
            ))}
          </div>

          <div className="event-list">
            {visibleEvents.map((weddingEvent, index) => (
              <article className="event-card" key={weddingEvent.id}>
                <div className="event-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</div>
                <div className="event-main">
                  <div className="event-topline">
                    <div>
                      <p className="event-date">{formatEventDate(weddingEvent.startsAt)}</p>
                      <p className="event-time">{formatEventTime(weddingEvent.startsAt, weddingEvent.endsAt)} IST</p>
                    </div>
                    <button
                      className="calendar-button"
                      type="button"
                      onClick={() => downloadEventIcs(weddingEvent)}
                      aria-label={`Add ${weddingEvent.title} to calendar`}
                    >
                      + Calendar
                    </button>
                  </div>
                  <h3>{weddingEvent.title}</h3>
                  <p className="event-venue">{weddingEvent.venue}</p>
                  <p className="event-description">{weddingEvent.description}</p>
                  <div className="event-details">
                    <div><span>Attire</span><p>{weddingEvent.dressCode}</p></div>
                    <div className="food-detail"><span>Dining</span><p>{weddingEvent.food}</p></div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          id="panel-travel"
          role="tabpanel"
          aria-labelledby="tab-travel"
          hidden={activeTab !== "travel"}
          className="panel"
        >
          <div className="section-heading">
            <p className="section-kicker">Arrive with ease</p>
            <h2>Travel & Hospitality</h2>
            <p>Venue navigation, campus etiquette, and people ready to help.</p>
          </div>

          <article className="venue-card">
            <div className="venue-image">
              <Image
                src="/images/sarangpur-campus.webp"
                alt="Aerial view of the BAPS Shri Swaminarayan Mandir campus in Sarangpur, with white marble mandirs and formal gardens"
                fill
                sizes="(max-width: 760px) calc(100vw - 24px), 360px"
              />
            </div>
            <div className="venue-content">
              <p className="card-label">Primary wedding venue</p>
              <h3>{VENUE.name}</h3>
              <p>{VENUE.address}</p>
              <a className="primary-button" href={VENUE.mapsUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>
            </div>
          </article>

          <div className="travel-grid">
            <article className="info-card">
              <p className="card-label">Getting there</p>
              <h3>Connections</h3>
              <dl className="route-list">
                <div><dt>Ahmedabad Airport</dt><dd>~155 km · ~3 hours</dd></div>
                <div><dt>Bhavnagar Airport</dt><dd>~85 km · ~1 hour 45 min</dd></div>
                <div><dt>Botad Junction</dt><dd>~15 km · ~25 minutes</dd></div>
              </dl>
            </article>
            <article className="info-card etiquette-card">
              <p className="card-label">Mandir campus</p>
              <h3>A few notes</h3>
              <ul>
                <li>All meals are pure sattvik, with no onion, garlic, and asafoetida.</li>
                <li>Modest traditional attire is requested on campus.</li>
              </ul>
            </article>
          </div>

          <div className="contacts-section">
            <div className="section-heading compact"><h3>Hospitality desk</h3><p>Call or message us if your plans change.</p></div>
            <div className="contact-list">
              {HOSPITALITY_CONTACTS.map((contact) => {
                const digits = contact.phone.replace(/\D/g, "");
                return (
                  <article className="contact-card" key={contact.name}>
                    <div className="avatar" aria-hidden="true">{contact.name.split(" ").map((part) => part[0]).join("")}</div>
                    <div><h4>{contact.name}</h4><p>{contact.role}</p><span>{contact.phone}</span></div>
                    <div className="contact-actions">
                      <a href={`tel:+${digits}`} aria-label={`Call ${contact.name}`}>Call</a>
                      <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" aria-label={`Message ${contact.name} on WhatsApp`}>WhatsApp</a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="panel-mandir"
          role="tabpanel"
          aria-labelledby="tab-mandir"
          hidden={activeTab !== "mandir"}
          className="panel"
        >
          <MandirGuide />
        </section>

        <section
          id="panel-rsvp"
          role="tabpanel"
          aria-labelledby="tab-rsvp"
          hidden={activeTab !== "rsvp"}
          className="panel"
        >
          <div className="section-heading"><p className="section-kicker">We hope you can join us</p><h2>RSVP & Guest Pass</h2><p>Your response is stored privately and can be updated from the same invitation link.</p></div>

          {!guestFeaturesAvailable ? (
            <div className="locked-card"><span aria-hidden="true">✦</span><h3>Personal invitation required</h3><p>Use the private link sent to your family to RSVP and receive your guest pass.</p></div>
          ) : confirmation && !editingRsvp ? (
            <>
              {!backendConfigured && <p className="preview-notice" role="status">Preview mode: this guest pass is not saved. Connect Supabase before collecting real responses.</p>}
              <article className="guest-pass">
                <div className="pass-decoration" aria-hidden="true">P&amp;P</div>
                <div className="pass-top"><div><p>Official guest pass</p><h3>Pujan & Pioni</h3></div><span>{confirmation.status === "attending" ? "Confirmed" : "With blessings"}</span></div>
                <div className="pass-body">
                  <div><small>Guest / family</small><strong>{confirmation.guestName}</strong></div>
                  <div className="pass-grid"><div><small>Response</small><strong>{confirmation.status === "attending" ? "Joyfully attending" : "Unable to attend"}</strong></div><div><small>Party size</small><strong>{confirmation.status === "attending" ? confirmation.guestCount : "—"}</strong></div></div>
                  {confirmation.status === "attending" && <div><small>Registered events</small><div className="pass-tags">{events.filter((item) => confirmation.eventIds.includes(item.id)).map((item) => <span key={item.id}>{item.title}</span>)}</div></div>}
                {confirmation.shareBlessing && confirmation.notes && <div><small>Blessing</small><strong className="pass-blessing">Shared on the blessings wall</strong></div>}
                </div>
                <div className="pass-footer"><span>Saved {new Date(confirmation.savedAt).toLocaleString("en-IN")}</span><button type="button" onClick={() => setEditingRsvp(true)}>Edit RSVP</button></div>
              </article>
            </>
          ) : (
            <>
              {!backendConfigured && <p className="preview-notice" role="status">Preview mode: try the full RSVP flow below. Nothing is sent or saved.</p>}
              <form className="rsvp-form" onSubmit={submitRsvp}>
                <div className={rsvpStatus === "attending" ? "form-grid two-columns" : "form-grid"}>
                  <label><span>{backendConfigured ? "Invited guest / family" : "Guest / family name"}</span><input name="guestName" type="text" required minLength={2} maxLength={120} defaultValue={confirmation?.guestName ?? guestName} autoComplete="name" readOnly={backendConfigured} />{backendConfigured && <small>This name is fixed by the private invitation.</small>}</label>
                  {rsvpStatus === "attending" && <label><span>WhatsApp / phone</span><input name="phone" type="tel" required minLength={7} maxLength={24} inputMode="tel" autoComplete="tel" defaultValue={confirmation?.phone ?? ""} placeholder="+91 98765 43210" /></label>}
                </div>

                <fieldset className="choice-fieldset">
                  <legend>Will you be joining us?</legend>
                  <div className="choice-grid">
                    <label className={rsvpStatus === "attending" ? "selected" : ""}><input type="radio" name="status" value="attending" checked={rsvpStatus === "attending"} onChange={() => setRsvpStatus("attending")} /><span>Joyfully attending</span></label>
                    <label className={rsvpStatus === "declined" ? "selected" : ""}><input type="radio" name="status" value="declined" checked={rsvpStatus === "declined"} onChange={() => setRsvpStatus("declined")} /><span>Regretfully decline</span></label>
                  </div>
                </fieldset>

                {rsvpStatus === "attending" && (
                  <>
                    <label className="select-label"><span>Number of guests *</span><select name="guestCount" defaultValue={confirmation?.guestCount ? String(confirmation.guestCount) : ""} required><option value="" disabled>Select number of guests</option>{Array.from({ length: maxPartySize }, (_, index) => index + 1).map((count) => <option value={count} key={count}>{count} {count === 1 ? "guest" : "guests"}</option>)}</select><small>This invitation allows up to {maxPartySize} guests.</small></label>
                    <fieldset className="events-fieldset"><legend>Events attending</legend><div className="event-choices">{events.map((weddingEvent) => (
                      <label key={weddingEvent.id}><input type="checkbox" checked={selectedEventIds.includes(weddingEvent.id)} onChange={(change) => setSelectedEventIds((current) => change.target.checked ? [...current, weddingEvent.id] : current.filter((id) => id !== weddingEvent.id))} /><span><b>{weddingEvent.title}</b><small>{formatEventDate(weddingEvent.startsAt)} · {formatEventTime(weddingEvent.startsAt, weddingEvent.endsAt)}</small></span></label>
                    ))}</div></fieldset>
                  </>
                )}

                <label><span>Blessing or message for the couple <em>Optional</em></span><textarea name="notes" rows={3} maxLength={1000} defaultValue={confirmation?.notes ?? ""} placeholder="Share your blessings and warm wishes…" /></label>
                <label className="blessing-consent"><input name="shareBlessing" type="checkbox" defaultChecked={confirmation?.shareBlessing ?? false} /><span>I am happy for my family name and this message to appear on the public blessings wall after approval.</span></label>
                {rsvpError && <p className="form-message error-message" role="alert">{rsvpError}</p>}
                <button className="primary-button submit-button" type="submit" disabled={rsvpSubmitting}>{rsvpSubmitting ? "Saving your RSVP…" : rsvpStatus === "attending" ? "Confirm RSVP & generate pass" : "Send our response"}</button>
                <p className="privacy-note">Your contact details are used only for wedding hospitality and are never shown on the public site.</p>
              </form>
            </>
          )}
        </section>

        <div className="blessings-wall">
            <div className="section-heading compact">
              <p className="section-kicker">Words from loved ones</p>
              <h3>Blessings for Pujan & Pioni</h3>
              <p>Messages guests have chosen to share with everyone.</p>
            </div>
            {blessings.length ? (
              <>
                <div className="blessing-grid" role="region" aria-label="Guest blessings" tabIndex={0}>
                  {blessings.map((blessing) => (
                    <article className="blessing-card" key={blessing.id}>
                      <span aria-hidden="true">“</span>
                      <p>{blessing.message}</p>
                      <footer>{blessing.guestName}</footer>
                    </article>
                  ))}
                </div>
                {blessingsHasMore && <button className="blessings-more" type="button" onClick={() => void loadMoreBlessings()} disabled={blessingsLoading}>{blessingsLoading ? "Loading blessings…" : "Show more blessings"}</button>}
              </>
            ) : <p className="blessings-empty">Guest blessings will appear here as people respond.</p>}
        </div>
      </div>

      <footer className="site-footer">
        <p>With love, the Mehta & Karangia families</p>
        <span>Made for a joyful, seamless celebration</span>
      </footer>
    </main>
  );
}
