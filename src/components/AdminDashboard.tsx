"use client";
import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getBrowserSupabaseClient } from "@/lib/supabase/browser";
import { indiaDateTimeInputToIso, toIndiaDateTimeInput } from "@/lib/date";
import type { WeddingEvent } from "@/types";

type AdminSection = "overview" | "events" | "invitations" | "rsvps" | "blessings";
type AdminBlessing = {
  id: string;
  guestName: string;
  message: string;
  status: "pending" | "approved" | "hidden";
  updatedAt: string;
};
type AdminRsvp = {
  id: string;
  invitedName: string;
  guestName: string;
  phone: string;
  status: "attending" | "declined";
  guestCount: number;
  eventIds: string[];
  events: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
};
type InvitationRow = {
  id: string;
  guest_name: string;
  max_party_size: number;
  enabled: boolean;
  created_at: string;
  last_opened_at: string | null;
  last_used_at: string | null;
};

async function readJson<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(body.error || "Request failed.");
  return body;
}

function EventEditor({ event, token, onSaved }: { event: WeddingEvent; token: string; onSaved: (event: WeddingEvent) => void }) {
  const [draft, setDraft] = useState(event);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update<K extends keyof WeddingEvent>(key: K, value: WeddingEvent[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function save(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(draft),
      });
      const result = await readJson<{ event: WeddingEvent }>(response);
      setDraft(result.event);
      onSaved(result.event);
      setMessage("Changes published.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-event-card" onSubmit={save}>
      <div className="admin-card-heading"><div><span>Live event</span><h3>{draft.title}</h3></div><button className="primary-button compact-button" type="submit" disabled={saving}>{saving ? "Publishing…" : "Publish changes"}</button></div>
      <div className="admin-form-grid">
        <label><span>Event name</span><input value={draft.title} onChange={(change) => update("title", change.target.value)} required /></label>
        <label><span>URL slug</span><input value={draft.slug} onChange={(change) => update("slug", change.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} required /></label>
        <label><span>Start · India time</span><input type="datetime-local" value={toIndiaDateTimeInput(draft.startsAt)} onChange={(change) => update("startsAt", indiaDateTimeInputToIso(change.target.value))} required /></label>
        <label><span>End · India time</span><input type="datetime-local" value={toIndiaDateTimeInput(draft.endsAt)} onChange={(change) => update("endsAt", indiaDateTimeInputToIso(change.target.value))} required /></label>
        <label className="full-field"><span>Venue</span><input value={draft.venue} onChange={(change) => update("venue", change.target.value)} required /></label>
        <label className="full-field"><span>Dress code</span><input value={draft.dressCode} onChange={(change) => update("dressCode", change.target.value)} required /></label>
        <label className="full-field menu-field"><span>Food menu</span><textarea rows={3} value={draft.food} onChange={(change) => update("food", change.target.value)} required /><small>This updates the Dining section immediately.</small></label>
        <label className="full-field"><span>Description</span><textarea rows={3} value={draft.description} onChange={(change) => update("description", change.target.value)} required /></label>
        <label><span>Display order</span><input type="number" min="0" max="10000" value={draft.sortOrder} onChange={(change) => update("sortOrder", Number(change.target.value))} required /></label>
      </div>
      {message && <p className="form-message success-message" role="status">{message}</p>}
      {error && <p className="form-message error-message" role="alert">{error}</p>}
    </form>
  );
}

export function AdminDashboard({ authConfigured }: { authConfigured: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(authConfigured);
  const [email, setEmail] = useState("");
  const [loginMessage, setLoginMessage] = useState("");
  const [loginError, setLoginError] = useState("");
  const [section, setSection] = useState<AdminSection>("overview");
  const [events, setEvents] = useState<WeddingEvent[]>([]);
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [rsvps, setRsvps] = useState<AdminRsvp[]>([]);
  const [blessings, setBlessings] = useState<AdminBlessing[]>([]);
  const [rsvpSearch, setRsvpSearch] = useState("");
  const [rsvpStatusFilter, setRsvpStatusFilter] = useState<"all" | "attending" | "declined">("all");
  const [rsvpEventFilter, setRsvpEventFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [newLink, setNewLink] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  const token = session?.access_token ?? "";

  const filteredRsvps = useMemo(() => {
    const query = rsvpSearch.trim().toLowerCase();
    return rsvps.filter((rsvp) => {
      const matchesSearch = !query || [rsvp.guestName, rsvp.invitedName, rsvp.phone]
        .some((value) => value.toLowerCase().includes(query));
      const matchesStatus = rsvpStatusFilter === "all" || rsvp.status === rsvpStatusFilter;
      const matchesEvent = rsvpEventFilter === "all" || rsvp.eventIds.includes(rsvpEventFilter);
      return matchesSearch && matchesStatus && matchesEvent;
    });
  }, [rsvpEventFilter, rsvpSearch, rsvpStatusFilter, rsvps]);

  const eventAttendance = useMemo(() => events.map((event) => {
    const responses = rsvps.filter(
      (rsvp) => rsvp.status === "attending" && rsvp.eventIds.includes(event.id),
    );
    return {
      event,
      responses,
      households: responses.length,
      guests: responses.reduce((total, rsvp) => total + rsvp.guestCount, 0),
    };
  }), [events, rsvps]);

  useEffect(() => {
    const authError = new URLSearchParams(window.location.search).get("authError");
    if (authError) {
      window.queueMicrotask(() => setLoginError(authError));
      window.history.replaceState({}, "", "/admin");
    }

    const client = getBrowserSupabaseClient();
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data } = client.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);

  const adminFetch = useCallback(async <T,>(path: string, init?: RequestInit) => {
    const response = await fetch(path, {
      ...init,
      cache: "no-store",
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
        Authorization: `Bearer ${token}`,
      },
    });
    return readJson<T>(response);
  }, [token]);

  const loadSection = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setPageError("");
    try {
      if (section === "overview") {
        const [eventResult, invitationResult, rsvpResult, blessingResult] = await Promise.all([
          adminFetch<{ events: WeddingEvent[] }>("/api/admin/events"),
          adminFetch<{ invitations: InvitationRow[] }>("/api/admin/invitations"),
          adminFetch<{ rsvps: AdminRsvp[] }>("/api/admin/rsvps"),
          adminFetch<{ blessings: AdminBlessing[] }>("/api/admin/blessings"),
        ]);
        setEvents(eventResult.events);
        setInvitations(invitationResult.invitations);
        setRsvps(rsvpResult.rsvps);
        setBlessings(blessingResult.blessings);
      } else if (section === "events") {
        const result = await adminFetch<{ events: WeddingEvent[] }>("/api/admin/events");
        setEvents(result.events);
      } else if (section === "invitations") {
        const result = await adminFetch<{ invitations: InvitationRow[] }>("/api/admin/invitations");
        setInvitations(result.invitations);
      } else if (section === "rsvps") {
        const result = await adminFetch<{ rsvps: AdminRsvp[] }>("/api/admin/rsvps");
        setRsvps(result.rsvps);
      } else {
        const result = await adminFetch<{ blessings: AdminBlessing[] }>("/api/admin/blessings");
        setBlessings(result.blessings);
      }
    } catch (requestError) {
      setPageError(requestError instanceof Error ? requestError.message : "Unable to load admin data.");
    } finally {
      setLoading(false);
    }
  }, [adminFetch, section, token]);

  useEffect(() => {
    // Loading authenticated server data is the external synchronization performed by this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadSection();
  }, [loadSection]);

  async function sendMagicLink(event: React.FormEvent) {
    event.preventDefault();
    setLoginError("");
    setLoginMessage("");
    const client = getBrowserSupabaseClient();
    if (!client) return;
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/admin`, shouldCreateUser: false },
    });
    if (error) setLoginError(error.message);
    else setLoginMessage("Check your inbox for the secure sign-in link.");
  }

  async function copyInvitationLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopyStatus("Copied to clipboard.");
      return;
    } catch {
      const field = document.createElement("textarea");
      field.value = link;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      setCopyStatus(copied ? "Copied to clipboard." : "Copy failed. Select the link and copy it manually.");
    }
  }

  async function createInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPageError("");
    setNewLink("");
    setCopyStatus("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const guestName = String(form.get("guestName") ?? "");
    try {
      const result = await adminFetch<{ link: string }>("/api/admin/invitations", {
        method: "POST",
        body: JSON.stringify({
          guestName,
          maxPartySize: Number(form.get("maxPartySize") ?? 6),
        }),
      });
      setNewLink(result.link);
      setNewLinkLabel(guestName);
      setCopyStatus("Link generated. Copy or test it before sharing.");
      formElement.reset();
      await loadSection();
    } catch (requestError) {
      setPageError(requestError instanceof Error ? requestError.message : "Unable to create invitation.");
    }
  }

  async function toggleInvitation(invitation: InvitationRow) {
    try {
      await adminFetch("/api/admin/invitations", {
        method: "PATCH",
        body: JSON.stringify({ id: invitation.id, enabled: !invitation.enabled }),
      });
      await loadSection();
    } catch (requestError) {
      setPageError(requestError instanceof Error ? requestError.message : "Unable to update invitation.");
    }
  }

  async function replaceInvitationLink(invitation: InvitationRow) {
    const confirmed = window.confirm(
      `Replace the private link for ${invitation.guest_name}? The previous link will stop working immediately.`,
    );
    if (!confirmed) return;

    setPageError("");
    try {
      const result = await adminFetch<{ link: string }>("/api/admin/invitations", {
        method: "PATCH",
        body: JSON.stringify({ id: invitation.id, regenerate: true }),
      });
      setNewLink(result.link);
      setNewLinkLabel(invitation.guest_name);
      await copyInvitationLink(result.link);
      await loadSection();
    } catch (requestError) {
      setPageError(requestError instanceof Error ? requestError.message : "Unable to replace invitation link.");
    }
  }

  async function deleteInvitation(invitation: InvitationRow) {
    const confirmation = window.prompt(
      `Permanently delete ${invitation.guest_name} and its saved RSVP? Type DELETE to continue.`,
    );
    if (confirmation !== "DELETE") return;

    setPageError("");
    try {
      const result = await adminFetch<{ deletedRsvps: number }>("/api/admin/invitations", {
        method: "DELETE",
        body: JSON.stringify({ id: invitation.id, confirmation }),
      });
      setNewLink("");
      setNewLinkLabel("");
      setCopyStatus("");
      await loadSection();
      window.alert(
        `Deleted ${invitation.guest_name}${result.deletedRsvps ? ` and ${result.deletedRsvps} related RSVP` : ""}.`,
      );
    } catch (requestError) {
      setPageError(requestError instanceof Error ? requestError.message : "Unable to delete invitation.");
    }
  }

  async function moderateBlessing(blessing: AdminBlessing, status: "approved" | "hidden") {
    setPageError("");
    try {
      await adminFetch("/api/admin/blessings", {
        method: "PATCH",
        body: JSON.stringify({ id: blessing.id, status }),
      });
      await loadSection();
    } catch (requestError) {
      setPageError(requestError instanceof Error ? requestError.message : "Unable to moderate blessing.");
    }
  }

  function exportRsvps() {
    const safeCell = (value: string | number) => {
      let text = String(value);
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const rows = [
      [
        "Updated",
        "Invited name",
        "Submitted name",
        "Phone",
        "Status",
        "Guest count",
        ...events.map((event) => event.title),
        "Blessing",
      ],
      ...filteredRsvps.map((rsvp) => [
        rsvp.updatedAt,
        rsvp.invitedName,
        rsvp.guestName,
        rsvp.phone,
        rsvp.status,
        rsvp.guestCount,
        ...events.map((event) => rsvp.eventIds.includes(event.id) ? "Yes" : "No"),
        rsvp.notes,
      ]),
    ];
    const csv = rows.map((row) => row.map(safeCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `wedding-rsvps-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!authConfigured) {
    return <main className="admin-login"><div className="admin-login-card"><p className="eyebrow">Wedding administration</p><h1>Connect Supabase first</h1><p>Add the Supabase environment variables from <code>.env.example</code>, then return here to manage the schedule.</p><Link className="primary-button" href="/">Back to companion</Link></div></main>;
  }

  if (authLoading) return <main className="admin-login"><div className="loading-card">Checking your session…</div></main>;

  if (!session) {
    return (
      <main className="admin-login">
        <form className="admin-login-card" onSubmit={sendMagicLink}>
          <p className="eyebrow">Private administration</p>
          <h1>Manage the celebration</h1>
          <p>Use an administrator email address to receive a secure sign-in link.</p>
          <label><span>Email address</span><input type="email" required autoComplete="email" value={email} onChange={(change) => setEmail(change.target.value)} /></label>
          {loginMessage && <p className="form-message success-message" role="status">{loginMessage}</p>}
          {loginError && <p className="form-message error-message" role="alert">{loginError}</p>}
          <button className="primary-button submit-button" type="submit">Email me a sign-in link</button>
          <Link href="/">Return to wedding companion</Link>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div><p className="eyebrow">Pujan & Pioni</p><h1>Wedding control room</h1><p>Update the live schedule, menus, invitations, and guest responses.</p></div>
        <div className="admin-user"><span>{session.user.email}</span><button type="button" onClick={() => getBrowserSupabaseClient()?.auth.signOut()}>Sign out</button><a href="/" target="_blank" rel="noopener noreferrer">View companion ↗</a></div>
      </header>

      <nav className="admin-nav" aria-label="Administration sections">
        {(["overview", "events", "invitations", "rsvps", "blessings"] as const).map((item) => <button type="button" key={item} className={section === item ? "active" : ""} onClick={() => setSection(item)}>{item === "events" ? "Schedule & menus" : item === "rsvps" ? "RSVP responses" : item}</button>)}
      </nav>

      <div className="admin-content">
        {pageError && <p className="form-message error-message" role="alert">{pageError}</p>}
        {loading ? <div className="loading-card">Loading…</div> : null}

        {!loading && section === "overview" && (
          <section>
            <div className="admin-section-heading split-heading">
              <div><p className="section-kicker">Everything in one place</p><h2>Celebration overview</h2><p>Live totals and recent records from your Supabase PostgreSQL database.</p></div>
              <button className="primary-button compact-button" type="button" onClick={() => void loadSection()}>Refresh all data</button>
            </div>
            <div className="overview-stats">
              <article><span>Events</span><strong>{events.length}</strong><small>Published schedule items</small></article>
              <article><span>Invitations</span><strong>{invitations.filter((item) => item.enabled).length}</strong><small>{invitations.length} total links</small></article>
              <article><span>Invited capacity</span><strong>{invitations.filter((item) => item.enabled).reduce((total, item) => total + item.max_party_size, 0)}</strong><small>Maximum guests across enabled links</small></article>
              <article><span>RSVPs</span><strong>{rsvps.length}</strong><small>{rsvps.filter((item) => item.status === "attending").length} attending responses</small></article>
              <article><span>Expected guests</span><strong>{rsvps.filter((item) => item.status === "attending").reduce((total, item) => total + item.guestCount, 0)}</strong><small>Across attending families</small></article>
              <article><span>Blessings</span><strong>{blessings.filter((item) => item.status === "approved").length}</strong><small>{blessings.filter((item) => item.status === "hidden").length} hidden</small></article>
            </div>
            <div className="overview-grid">
              <article className="overview-panel">
                <div className="overview-panel-heading"><div><span>Schedule</span><h3>Events and menus</h3></div><button type="button" onClick={() => setSection("events")}>Manage</button></div>
                <div className="overview-list">{events.map((item) => <div key={item.id}><div><strong>{item.title}</strong><small>{new Date(item.startsAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</small></div><p>{item.food}</p></div>)}</div>
              </article>
              <article className="overview-panel">
                <div className="overview-panel-heading"><div><span>Guest responses</span><h3>Latest RSVPs</h3></div><button type="button" onClick={() => setSection("rsvps")}>View all</button></div>
                <div className="overview-list">{rsvps.length ? rsvps.slice(0, 8).map((item) => <div key={item.id}><div><strong>{item.guestName}</strong><small>{item.phone || "No phone collected"}</small></div><p>{item.status === "attending" ? `${item.guestCount} guests` : "Declined"}</p></div>) : <p className="overview-empty">No responses yet.</p>}</div>
              </article>
              <article className="overview-panel">
                <div className="overview-panel-heading"><div><span>Private links</span><h3>Invitations</h3></div><button type="button" onClick={() => setSection("invitations")}>Manage</button></div>
                <div className="overview-list">{invitations.length ? invitations.slice(0, 8).map((item) => <div key={item.id}><div><strong>{item.guest_name}</strong><small>Up to {item.max_party_size} guests</small></div><p>{item.enabled ? "Enabled" : "Disabled"}</p></div>) : <p className="overview-empty">No invitations generated yet.</p>}</div>
              </article>
            </div>
          </section>
        )}

        {!loading && section === "events" && (
          <section>
            <div className="admin-section-heading"><div><p className="section-kicker">Published instantly</p><h2>Schedule & menus</h2><p>Times are entered in India Standard Time. Guests receive updates within one minute.</p></div></div>
            <div className="admin-event-list">{events.map((weddingEvent) => <EventEditor key={weddingEvent.id} event={weddingEvent} token={token} onSaved={(saved) => setEvents((current) => current.map((item) => item.id === saved.id ? saved : item))} />)}</div>
          </section>
        )}

        {!loading && section === "invitations" && (
          <section>
            <div className="admin-section-heading"><div><p className="section-kicker">Personal guest links</p><h2>Invitations</h2><p>Links are stored as secure hashes. A lost link can be replaced, which immediately invalidates the previous one.</p></div></div>
            <div className="invitation-capacity"><strong>{invitations.filter((item) => item.enabled).reduce((total, item) => total + item.max_party_size, 0)}</strong><span>maximum guests invited across {invitations.filter((item) => item.enabled).length} enabled invitations</span></div>
            <form className="invitation-creator" onSubmit={createInvitation}>
              <label><span>Guest / family name</span><input name="guestName" required minLength={2} maxLength={120} placeholder="Rajesh Mehta and Family" /></label>
              <label><span>Maximum party size</span><input name="maxPartySize" type="number" min="1" max="30" defaultValue="6" required /></label>
              <button className="primary-button" type="submit">Generate private link</button>
            </form>
            {newLink && (
              <div className="generated-link">
                <div>
                  <strong>Private link for {newLinkLabel}</strong>
                  <input aria-label={`Private invitation link for ${newLinkLabel}`} value={newLink} readOnly onFocus={(event) => event.currentTarget.select()} />
                  <small>{copyStatus}</small>
                </div>
                <div className="generated-link-actions">
                  <button type="button" onClick={() => void copyInvitationLink(newLink)}>Copy link</button>
                  <a href={newLink} target="_blank" rel="noopener noreferrer">Test link</a>
                </div>
              </div>
            )}
            <div className="admin-table-wrap"><table><thead><tr><th>Guest</th><th>Party</th><th>Status</th><th>Last opened</th><th>Last RSVP activity</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{invitations.map((invitation) => <tr key={invitation.id}><td>{invitation.guest_name}</td><td>{invitation.max_party_size}</td><td><span className={`status-pill ${invitation.enabled ? "enabled" : "disabled"}`}>{invitation.enabled ? "Enabled" : "Disabled"}</span></td><td>{invitation.last_opened_at ? new Date(invitation.last_opened_at).toLocaleString() : "Not opened"}</td><td>{invitation.last_used_at ? new Date(invitation.last_used_at).toLocaleString() : "No response yet"}</td><td><div className="table-actions"><button type="button" onClick={() => replaceInvitationLink(invitation)}>Replace & copy link</button><button type="button" onClick={() => toggleInvitation(invitation)}>{invitation.enabled ? "Disable" : "Enable"}</button><button className="danger-button" type="button" onClick={() => deleteInvitation(invitation)}>Delete</button></div></td></tr>)}</tbody></table></div>
          </section>
        )}

        {!loading && section === "rsvps" && (
          <section>
            <div className="admin-section-heading split-heading">
              <div><p className="section-kicker">Private guest data</p><h2>RSVP responses</h2><p>Review headcounts by event, filter families instantly, and export one Yes/No column per ceremony.</p></div>
              <button className="primary-button compact-button" type="button" onClick={exportRsvps} disabled={!filteredRsvps.length}>Export filtered CSV</button>
            </div>

            <div className="attendance-grid">
              {eventAttendance.map(({ event, responses, households, guests }) => (
                <article className="attendance-card" key={event.id}>
                  <span>Event attendance</span>
                  <h3>{event.title}</h3>
                  <div><strong>{guests}</strong><small>guests</small><strong>{households}</strong><small>families</small></div>
                  <details>
                    <summary>View attending families</summary>
                    {responses.length ? <ul>{responses.map((rsvp) => <li key={rsvp.id}><span>{rsvp.guestName}</span><b>{rsvp.guestCount}</b></li>)}</ul> : <p>No attending families yet.</p>}
                  </details>
                </article>
              ))}
            </div>

            <div className="rsvp-toolbar">
              <label><span>Search guests</span><input type="search" value={rsvpSearch} onChange={(event) => setRsvpSearch(event.target.value)} placeholder="Name or phone number" /></label>
              <label><span>Response</span><select value={rsvpStatusFilter} onChange={(event) => setRsvpStatusFilter(event.target.value as "all" | "attending" | "declined")}><option value="all">All responses</option><option value="attending">Attending</option><option value="declined">Declined</option></select></label>
              <label><span>Event</span><select value={rsvpEventFilter} onChange={(event) => setRsvpEventFilter(event.target.value)}><option value="all">All events</option>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select></label>
              <p><strong>{filteredRsvps.length}</strong> matching families · <strong>{filteredRsvps.filter((item) => item.status === "attending").reduce((total, item) => total + item.guestCount, 0)}</strong> guests</p>
            </div>

            {filteredRsvps.length ? (
              <div className="admin-table-wrap"><table><thead><tr><th>Guest</th><th>Contact</th><th>Response</th><th>Party</th><th>Events</th><th>Blessing</th><th>Updated</th></tr></thead><tbody>{filteredRsvps.map((rsvp) => <tr key={rsvp.id}><td><strong>{rsvp.guestName}</strong>{rsvp.invitedName !== rsvp.guestName && <small className="table-subtext">Invited as {rsvp.invitedName}</small>}</td><td>{rsvp.phone || "—"}</td><td><span className={`status-pill ${rsvp.status === "attending" ? "enabled" : "disabled"}`}>{rsvp.status}</span></td><td>{rsvp.status === "attending" ? rsvp.guestCount : "—"}</td><td><div className="event-tag-list">{rsvp.events.length ? rsvp.events.map((event) => <span key={event}>{event}</span>) : "—"}</div></td><td>{rsvp.notes || "—"}</td><td>{new Date(rsvp.updatedAt).toLocaleString()}</td></tr>)}</tbody></table></div>
            ) : <div className="empty-card"><h3>No matching RSVP responses</h3><p>Change the filters or wait for guests to respond.</p></div>}
          </section>
        )}
        {!loading && section === "blessings" && (
          <section>
            <div className="admin-section-heading"><div><p className="section-kicker">Guest messages</p><h2>Public blessings</h2><p>Opted-in messages publish automatically. Hide a message only when necessary.</p></div></div>
            {blessings.length ? <div className="moderation-grid">{blessings.map((blessing) => (
              <article className="moderation-card" key={blessing.id}>
                <div><span className={`status-pill ${blessing.status === "approved" ? "enabled" : "disabled"}`}>{blessing.status}</span><time>{new Date(blessing.updatedAt).toLocaleString()}</time></div>
                <blockquote>{blessing.message}</blockquote>
                <strong>{blessing.guestName}</strong>
                <footer><button type="button" onClick={() => moderateBlessing(blessing, blessing.status === "approved" ? "hidden" : "approved")}>{blessing.status === "approved" ? "Hide" : "Restore"}</button></footer>
              </article>
            ))}</div> : <div className="empty-card"><h3>No public blessings yet</h3><p>Opted-in messages will appear here after guests respond.</p></div>}
          </section>
        )}
      </div>
    </main>
  );
}
