import Image from "next/image";
import {
  AARTI_TIMES,
  DARSHAN_WINDOWS,
  KASHTABHANJAN_HANUMANJI,
  OFFICIAL_ATTRACTIONS_URL,
  OFFICIAL_TIMINGS_URL,
  SARANGPUR_ATTRACTIONS,
} from "@/lib/sarangpur";

function TimingList({ entries }: { entries: ReadonlyArray<{ label: string; time: string }> }) {
  return (
    <dl className="mandir-time-list">
      {entries.map((entry) => (
        <div key={`${entry.label}-${entry.time}`}>
          <dt>{entry.label}</dt>
          <dd>{entry.time}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MandirGuide() {
  return (
    <div className="mandir-guide">
      <div className="section-heading">
        <p className="section-kicker">Sacred Sarangpur</p>
        <h2>Mandir & Campus Guide</h2>
        <p>Explore the spiritual heritage of the campus and keep daily darshan and aarti times close at hand.</p>
      </div>

      <article className="mandir-feature">
        <div className="mandir-feature-image">
          <Image
            src="/images/mandir-visit.webp"
            alt="Elevated view of the white marble BAPS Shri Swaminarayan Mandir in Sarangpur, with patterned courtyards, gardens, and visitors"
            fill
            sizes="(max-width: 760px) calc(100vw - 24px), 520px"
          />
        </div>
        <div className="mandir-feature-copy">
          <p className="card-label">A place of devotion and seva</p>
          <h3>More than a wedding venue</h3>
          <p>Sarangpur is closely connected with the BAPS Guru Parampara and generations of spiritual learning, service, and devotion. Historic rooms, assembly spaces, memorials, and construction sites across the campus preserve that living legacy.</p>
          <p>Guests may wish to set aside quiet time to explore the campus respectfully, attend aarti, and experience the mandir beyond the wedding programme.</p>
        </div>
      </article>

      <section className="mandir-significance" aria-labelledby="mandir-significance-title">
        <div className="section-heading compact">
          <p className="section-kicker">Why Sarangpur matters</p>
          <h3 id="mandir-significance-title">A campus shaped by faith</h3>
        </div>
        <div className="significance-grid">
          <article><span>01</span><h4>Guru Parampara</h4><p>Places across the campus preserve memories of Shastriji Maharaj, Yogiji Maharaj, and Pramukh Swami Maharaj.</p></article>
          <article><span>02</span><h4>Living traditions</h4><p>Daily darshan, aarti, sabha, and study continue alongside the campus&apos;s historic spaces.</p></article>
          <article><span>03</span><h4>Seva in every detail</h4><p>From the historic well and lime works to the mandir and memorials, the campus reflects collective devotion expressed through service.</p></article>
        </div>
      </section>

      <section className="mandir-timings" aria-labelledby="mandir-timings-title">
        <div className="section-heading split-heading">
          <div><p className="section-kicker">Plan a peaceful visit</p><h3 id="mandir-timings-title">Daily Darshan & Aarti</h3><p>All times are shown in India Standard Time.</p></div>
          <span className="timing-count">4 activities · 11 time slots</span>
        </div>

        <div className="timing-grid">
          <article className="timing-card timing-card-featured">
            <div className="timing-card-heading"><span aria-hidden="true">◉</span><div><p>Murti</p><h4>Darshan</h4></div></div>
            <TimingList entries={DARSHAN_WINDOWS} />
          </article>
          <article className="timing-card">
            <div className="timing-card-heading"><span aria-hidden="true">✦</span><div><p>Daily</p><h4>Aarti</h4></div></div>
            <TimingList entries={AARTI_TIMES} />
          </article>
          <article className="timing-card timing-card-compact">
            <div className="timing-card-heading"><span aria-hidden="true">⌂</span><div><p>Open daily</p><h4>Campus</h4></div></div>
            <strong>7:00 AM – 8:15 PM</strong>
          </article>
          <article className="timing-card timing-card-compact">
            <div className="timing-card-heading"><span aria-hidden="true">❖</span><div><p>Daily</p><h4>Morning Sabha</h4></div></div>
            <strong>8:00 AM – 9:00 AM</strong>
          </article>
        </div>

        <aside className="timing-notice">
          <strong>Please reconfirm before travelling.</strong>
          <p>These are the daily times published by BAPS when this guide was prepared. Festival, seasonal, or operational changes may apply by February 2027.</p>
          <a href={OFFICIAL_TIMINGS_URL} target="_blank" rel="noopener noreferrer">Check current official timings ↗</a>
        </aside>
      </section>

      <section className="mandir-attractions" aria-labelledby="mandir-attractions-title">
        <div className="section-heading split-heading">
          <div><p className="section-kicker">While you are here</p><h3 id="mandir-attractions-title">Places of significance</h3><p>Open each card for a concise introduction.</p></div>
          <span className="attraction-count">{SARANGPUR_ATTRACTIONS.length + 1} places</span>
        </div>
        <div className="attraction-grid">
          {SARANGPUR_ATTRACTIONS.map((attraction, index) => (
            <article className="attraction-card" key={attraction.name}>
              <div className="attraction-image">
                <Image src={attraction.image} alt={attraction.alt} fill sizes="(max-width: 760px) calc(100vw - 24px), 430px" />
              </div>
              <details>
                <summary><span>{String(index + 1).padStart(2, "0")}</span><strong>{attraction.name}</strong><i aria-hidden="true">＋</i></summary>
                <p>{attraction.summary}</p>
              </details>
            </article>
          ))}
        </div>

        <article className="hanuman-feature hanuman-feature-attraction">
          <div className="hanuman-feature-image">
            <Image
              src={KASHTABHANJAN_HANUMANJI.image}
              alt={KASHTABHANJAN_HANUMANJI.alt}
              fill
              sizes="(max-width: 760px) calc(100vw - 24px), 430px"
            />
          </div>
          <div className="hanuman-feature-copy">
            <p className="card-label">A revered Sarangpur landmark · 15</p>
            <h3>{KASHTABHANJAN_HANUMANJI.name}</h3>
            <p>{KASHTABHANJAN_HANUMANJI.summary}</p>
          </div>
        </article>
      </section>

      <footer className="mandir-sources">
        <p>Content is paraphrased from the official BAPS Sarangpur visitor guides. Attraction images are used with permission from BAPS.</p>
        <div><a href={OFFICIAL_ATTRACTIONS_URL} target="_blank" rel="noopener noreferrer">Official major attractions ↗</a><a href={OFFICIAL_TIMINGS_URL} target="_blank" rel="noopener noreferrer">Official campus timings ↗</a></div>
      </footer>
    </div>
  );
}
