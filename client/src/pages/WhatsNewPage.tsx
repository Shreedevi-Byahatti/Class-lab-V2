// Teacher-facing "What's New" bulletin: a board of releases + full articles that
// explain each release well enough to skip a training call. The teacher's own
// read/ack markers persist to localStorage (device-local, so the green
// "acknowledged" status survives reloads); opening, acknowledging, and opening
// the lesson also fire a write-only beacon to the post_reads table (migration
// 014) so admins can see who has read what.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OptImage } from "@/components/shared/OptImage";
import { isStudentSession } from "@/lib/studentSession";
import { apiWhatsNewTrack } from "@/lib/api";
import { WHATS_NEW_ACK_KEY as ACK_KEY, readWhatsNewAcked as readAcked, notifyWhatsNewAcked } from "@/lib/whatsNew";

type Category = "lesson" | "feature" | "improve" | "fix";
type Post = {
  slug: string;
  category: Category;
  title: string;
  date: string;
  readTime: string;
  summary: string;
  thumb: string;
  cover?: string;
  grade?: string;
  /** Lesson-template id, so the article's CTA can open the actual project. */
  projectId?: string;
  featured?: boolean;
  Body?: () => JSX.Element;
};

const CAT_LABEL: Record<Category, string> = {
  lesson: "New Demo Class",
  feature: "✨ Feature",
  improve: "⚡ Improvement",
  fix: "🩹 Fix",
};

// ── localStorage read/ack. Device-local (the server beacon is the team-wide
//    record); ACK_KEY + readAcked live in lib/whatsNew so the TopNav unread
//    badge shares them without importing this heavy page module. ──────────
function ackPost(slug: string) {
  try {
    const a = readAcked(); a[slug] = Date.now();
    localStorage.setItem(ACK_KEY, JSON.stringify(a));
  } catch { /* quota / private-mode: the server beacon still records the ack */ }
}

export function WhatsNewPage() {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  // Lazy-init from localStorage so acknowledged posts render green on the FIRST
  // paint (no flash of "unread" before an effect runs).
  const [acked, setAcked] = useState<Record<string, number>>(() => readAcked());
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);

  // The scroller is this .wn container (main is overflow-hidden, so the window
  // never scrolls), and .wn stays mounted while board/article swap, so reset
  // ITS scroll on every view change (open an article, or go back), else the new
  // view shows mid-scroll.
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [openSlug]);

  const post = useMemo(() => POSTS.find((p) => p.slug === openSlug) ?? null, [openSlug]);
  // ?? POSTS[0] so a content edit that forgets to flag `featured` can never
  // white-screen the whole board on a null deref; rest excludes exactly the hero
  // by identity, so a stray second `featured` post still shows in the feed.
  const featured = POSTS.find((p) => p.featured) ?? POSTS[0];
  const rest = POSTS.filter((p) => p !== featured);

  function open(slug: string) {
    setOpenSlug(slug);
    if (!isStudentSession()) void apiWhatsNewTrack(slug, "open");
  }
  function acknowledge(slug: string) {
    ackPost(slug);
    setAcked(readAcked());
    notifyWhatsNewAcked(); // refresh the TopNav unread badge live
    if (!isStudentSession()) void apiWhatsNewTrack(slug, "ack");
  }
  function openLesson(p: Post) {
    if (!p.projectId) return;
    // Take the teacher straight to the project. SPA nav keeps the page alive, so
    // the fire-and-forget beacon completes on its own.
    if (!isStudentSession()) void apiWhatsNewTrack(p.slug, "open_lesson");
    navigate(`/projects/${p.projectId}`);
  }

  return (
    <div className="wn h-full overflow-y-auto" ref={scrollRef}>
      <style>{WN_CSS}</style>

      {post ? (
        // ══ ARTICLE ══
        <article className="wn-wrap wn-article">
          <button className="wn-back" onClick={() => setOpenSlug(null)}>← All updates</button>
          <div className="wn-arthero">
            <span className={`wn-tag ${post.category}`}>{CAT_LABEL[post.category]}{post.grade ? ` · ${post.grade}` : ""}</span>
            <h1>{post.title}</h1>
            <p className="wn-deck">{post.summary}</p>
          </div>
          <div className="wn-artmeta">
            <div className="wn-avatar">CL</div>
            <div><b>The ClassLab Team</b><small>Published {post.date} · {post.readTime}</small></div>
          </div>

          {post.Body ? <post.Body /> : (
            <p className="wn-comingsoon">The full write-up for this update is on its way. For now, the summary above covers what changed.</p>
          )}

          <div className={`wn-ack ${acked[post.slug] ? "is-done" : ""}`}>
            <div className="wn-ackrow-wrap">
              <h3>Ready to use it?</h3>
              <p>Let us know you've read this so the team knows everyone's set, with no follow-up training needed.</p>
              <div className="wn-ackrow">
                <button className="wn-btn wn-primary big" onClick={() => acknowledge(post.slug)}>✓ I've read this, I'm ready</button>
                {post.category === "lesson" && post.projectId && <button className="wn-btn wn-ghost" onClick={() => openLesson(post)}>Open lesson →</button>}
              </div>
            </div>
            <div className="wn-done">🎉 You're all set. Go wow your class!</div>
          </div>
        </article>
      ) : (
        // ══ BOARD ══
        <main className="wn-wrap">
          <div className="wn-boardhead">
            <div>
              <h1>What's New at ClassLab</h1>
              <p>New classes and updates for you and your class.</p>
            </div>
            <UnreadPill count={POSTS.filter((p) => !acked[p.slug]).length} />
          </div>

          <article className="wn-feature" onClick={() => open(featured.slug)}>
            <div className="wn-cover">
              <OptImage src={featured.cover ?? "/tiny/football/the-final.png"} alt="World Cup Shootout, the final" className="wn-coverimg" />
              <div className="wn-cbadge">Latest release</div>
            </div>
            <div className="wn-featbody">
              <div className="wn-feattop">
                <h2>{featured.title}{acked[featured.slug] ? <AckTick when={acked[featured.slug]} /> : null}</h2>
                <span className={`wn-tag ${featured.category}`}>{CAT_LABEL[featured.category]}</span>
              </div>
              <p className="wn-deck">{featured.summary}</p>
              <div className="wn-meta"><span>{featured.grade}</span><i /><span>{featured.date}</span><i /><span>{featured.readTime}</span></div>
              <div className="wn-ctarow">
                <button className="wn-btn wn-primary" onClick={(e) => { e.stopPropagation(); open(featured.slug); }}>See what's inside</button>
              </div>
            </div>
          </article>

          <div className="wn-feedlabel"><span>Also just released</span><div className="wn-line" /></div>
          <div className="wn-feed">
            {rest.map((p) => (
              <article key={p.slug} className={`wn-post ${p.category} ${!acked[p.slug] ? "unread" : ""}`} role="button" tabIndex={0} onClick={() => open(p.slug)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(p.slug); } }}>
                <div className="wn-postcover">
                  {p.cover
                    ? <OptImage src={p.cover} alt="" className="wn-coverimg" loading="lazy" />
                    : <span className={`wn-thumbemoji ${p.category}`}>{p.thumb}</span>}
                </div>
                <div className="wn-postmain">
                  <h3>{p.title}{acked[p.slug] ? <AckTick when={acked[p.slug]} /> : <span className="wn-new">NEW</span>}</h3>
                  <p>{p.summary}</p>
                </div>
                <div className="wn-side">
                  <span className={`wn-tag ${p.category}`}>{CAT_LABEL[p.category]}</span>
                  <small>{p.date} · {p.readTime}</small>
                </div>
              </article>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}

function UnreadPill({ count }: { count: number }) {
  if (count <= 0) return <span className="wn-unreadpill done"><span className="d" />You're all caught up</span>;
  return <span className="wn-unreadpill"><span className="d" />{count} unread for you</span>;
}

/** Compact acknowledged marker: a quiet green tick that reveals "Acknowledged
 *  on <date>" on hover. Replaces the verbose status chip. */
function AckTick({ when }: { when?: number }) {
  const label = when ? `Acknowledged on ${new Date(when).toLocaleDateString()}` : "Acknowledged";
  return <span className="wn-acktick" title={label} aria-label={label}>✓</span>;
}

// ── Annotated screenshot: REAL lesson art with numbered pins + a caption ────
type Pin = { n: number; x: string; y: string };
function Shot({ src, alt, caption, pins, notes }: { src: string; alt: string; caption: string; pins: Pin[]; notes: [number, string][] }) {
  return (
    <figure className="wn-fig">
      <div className="wn-shot">
        <div className="wn-shotimg">
          <OptImage src={src} alt={alt} className="wn-img" loading="lazy" />
          {pins.map((p) => <span className="wn-pin" style={{ left: p.x, top: p.y }} key={p.n}>{p.n}</span>)}
          <div className="wn-imgcap">{caption}</div>
        </div>
        <figcaption>
          {notes.map(([n, txt]) => (
            <div className="wn-an" key={n}><span className="n">{n}</span><div dangerouslySetInnerHTML={{ __html: txt }} /></div>
          ))}
        </figcaption>
      </div>
    </figure>
  );
}

// ── The real World Cup article ─────────────────────────────────────────────
function WorldCupArticle() {
  return (
    <>
      <div className="wn-tldr">
        <h3>The 60-second version</h3>
        <ul>
          <li><span className="e">⏱️</span><div><b>13 steps, about an hour, zero setup.</b> Open it in a room and go.</div></li>
          <li><span className="e">🧠</span><div><b>Teaches four coding ideas in order:</b> variables, then loops, then events, then if/then/else.</div></li>
          <li><span className="e">🎨</span><div><b>Students design their own kit with AI</b>, then win a penalty shootout to take the cup.</div></li>
          <li><span className="e">⚽</span><div><b>Every child picks their own striker,</b> a boy or a girl, who lifts the World Cup in a matching kit.</div></li>
          <li><span className="e">🙌</span><div><b>You don't need to code.</b> The lesson teaches itself on screen; you just cheer them on.</div></li>
        </ul>
      </div>

      <h2><span className="k">01</span>What your class will build</h2>
      <p>The whole lesson is one story: a football team's run to the World Cup. Each round is a match, and the matches introduce four coding ideas one at a time, first with a friendly animated diagram, then the students build it themselves. By the final whistle they've written a real if/then/else, and even debugged a coach's broken plan, without ever being told "now we'll learn conditionals."</p>

      <Shot
        src="/tiny/football/keeper-leap.png"
        alt="A quarter-final penalty: the keeper dives to the left as the striker lines up the ball"
        caption="Step 8 · Read his jump: Kova dives left"
        pins={[{ n: 1, x: "30%", y: "30%" }, { n: 2, x: "61%", y: "50%" }, { n: 3, x: "50%", y: "68%" }]}
        notes={[
          [1, "<b>The keeper commits LEFT.</b> He leans to a corner before the kick, and the student's whole job is to spot it."],
          [2, "<b>So aim RIGHT, into the empty corner.</b> “If he's on the left → aim right, else → aim left.” That's the if/then/else, felt before it's named."],
          [3, "<b>Power up and shoot.</b> Read him right and you score; read him wrong and he saves it. Reading the keeper is the whole game."],
        ]}
      />

      <h2><span className="k">02</span>The moment it clicks: they teach a computer with words</h2>
      <p>Right before the final, students design their champion kit. They don't pick from a menu. They <b>describe</b> it ("blue and gold with lightning stripes and a star badge"), press play, and watch the computer paint exactly what they asked for. It's a student's first real experience of instructing an AI, and it lands because the result is clearly <i>theirs</i>.</p>

      <Shot
        src="/tiny/football/make-it-yours.png"
        alt="A player celebrating in a custom-designed blue kit with orange lightning stripes and a star"
        caption="Step 11 · A kit this student designed with the AI"
        pins={[{ n: 1, x: "41%", y: "32%" }, { n: 2, x: "35%", y: "48%" }, { n: 3, x: "40%", y: "62%" }]}
        notes={[
          [1, "<b>Students describe the kit in plain words:</b> “blue with lightning stripes and a star.” No menus, no presets."],
          [2, "<b>The AI paints exactly that.</b> Their sentence becomes a real kit, their first taste of directing an AI."],
          [3, "<b>They wear it to the final</b>, name and number on the back."],
        ]}
      />

      <div className="wn-callout"><span className="e">💡</span><p><b>Why this works:</b> every idea is shown as an animation <i>before</i> a single block is dragged. Students watch it play out on screen first, then build it, so the code is just a label for something they already understand.</p></div>

      <h2><span className="k">03</span>How to run it in class <span className="wn-h2sub">(~1 hour)</span></h2>
      <div className="wn-steps">
        <div className="wn-step"><div className="when">before class</div><div className="what"><b>Play it through yourself first.</b> Open the project and complete it — every coding step has a 🗝️ key icon with the teacher answer and explanation, so self-practice covers everything you need to know.</div></div>
        <div className="wn-step"><div className="when">0-5 min</div><div className="what"><b>Set the scene.</b> "We're going to the World Cup, and you're going to code your way there." Open the room, share the play link.</div></div>
        <div className="wn-step"><div className="when">5-55 min</div><div className="what"><b>They play; you circulate.</b> Each concept is taught on screen right before it's needed. Let them read, try, and retry; the lesson is designed to be self-guided.</div></div>
        <div className="wn-step"><div className="when">during</div><div className="what"><b>Resist the urge to explain each concept ahead of time.</b> The lesson introduces every idea right before it's needed — your job is to encourage and nudge, not front-load.</div></div>
        <div className="wn-step"><div className="when">watch for</div><div className="what"><b>Step 8, "Read his jump"</b> is the first real if/then/else. If a student stalls, the built-in hints nudge them along one step at a time, so you don't have to explain conditionals.</div></div>
        <div className="wn-step"><div className="when">watch for</div><div className="what"><b>Step 11, the AI kit, is a moment worth naming.</b> When the AI paints the shirt a student described, say it out loud: "You gave instructions in plain English and a computer understood and acted on them — that's exactly what AI does."</div></div>
        <div className="wn-step"><div className="when">last 5</div><div className="what"><b>Celebrate the cup.</b> Have a few students show their kit and their winning shootout. Talking it through is where the concepts stick.</div></div>
      </div>

      <h2><span className="k">04</span>Quick answers</h2>
      <div className="wn-faq">
        <details open><summary>Do I need to know how to code?</summary><p>No. If you can run a video, you can run this. The lesson teaches every concept on screen; your job is to encourage and help students read.</p></details>
        <details><summary>What if a student finishes early?</summary><p>The final is a real nail-biter: five lives, and a tie counts as a loss, so it takes five clean keeper-reads to win 5-4. Most students replay it to beat their own score, or head back to the "design your kit" step to refine their kit.</p></details>
        <details><summary>Is this the right grade level?</summary><p>Built for Grades 3-5 (ages 8-11). Younger classes can do it with more support, and older students move fast and enjoy the debug round, where they fix a coach's backwards plan.</p></details>
      </div>
    </>
  );
}

function PizzaArticle() {
  return (
    <>
      <div className="wn-tldr">
        <h3>The 60-second version</h3>
        <ul>
          <li><span className="e">⏱️</span><div><b>11 steps, about 40 minutes, zero setup.</b> Open it in a room and go.</div></li>
          <li><span className="e">🍕</span><div><b>Fractions the concrete way:</b> halves, quarters, eighths, comparing them, and a fraction of a set.</div></li>
          <li><span className="e">🧮</span><div><b>Every order is a fraction problem</b> the student solves by cutting and topping a real pizza.</div></li>
          <li><span className="e">🙌</span><div><b>No maths prep.</b> The story carries it; you circulate and check.</div></li>
        </ul>
      </div>

      <h2><span className="k">01</span>What your class will practise</h2>
      <p>The whole lesson is one story: Nonna's pizzeria is losing customers to SliceBot, a flashy robot shop that's opened across the street. Students save it by getting every order exactly right, and every order is a fraction. They cut halves, then quarters; they compare a quarter with an eighth; they work out a fraction of a set; and they build a whole pizza from parts.</p>

      <Shot
        src="/tiny/pizza/slicebot-4-vs-8.jpg"
        alt="SliceBot holding two pizzas: one cut into four slices, one cut into eight"
        caption="Step 5 · Which slice is bigger, a quarter or an eighth?"
        pins={[{ n: 1, x: "22%", y: "72%" }, { n: 2, x: "74%", y: "70%" }, { n: 3, x: "48%", y: "52%" }]}
        notes={[
          [1, "<b>Cut into 4 slices, so each is 1/4.</b> Fewer cuts, bigger pieces."],
          [2, "<b>Cut into 8 slices, so each is 1/8.</b> More cuts, smaller pieces."],
          [3, "<b>So 1/4 is bigger than 1/8.</b> It trips up plenty of adults, but students get it just by seeing it."],
        ]}
      />

      <h2><span className="k">02</span>A fraction of a set, made real</h2>
      <p>Later, a customer wants olives on a quarter of the pizza. The pizza is laid out as 8 topping spots, so those 8 spots <i>are</i> the whole. A quarter of them is 2 spots, and the student adds olives until exactly those 2 are covered. There's no formula to memorise.</p>

      <Shot
        src="/tiny/pizza/quarter-olives.jpg"
        alt="A student topping a pizza that is marked into eight spots, with a bowl of olives nearby"
        caption="Step 6 · A quarter of the 8 spots gets olives"
        pins={[{ n: 1, x: "55%", y: "72%" }, { n: 2, x: "88%", y: "84%" }, { n: 3, x: "38%", y: "40%" }]}
        notes={[
          [1, "<b>The pizza has 8 spots.</b> The whole is 8."],
          [2, "<b>The order: olives on a quarter of them.</b>"],
          [3, "<b>1/4 of 8 spots = 2 spots, so 2 olives.</b> Fractions of a set, made concrete."],
        ]}
      />

      <div className="wn-callout"><span className="e">🍕</span><p><b>Why pizzas beat worksheets:</b> a fraction stops being a symbol and becomes something you can cut, compare, and count. Students who freeze at "1/4" happily serve "a quarter of the pizza." The lesson bookends it, too: they guess which slice is bigger on the very first screen, then prove it by the last.</p></div>

      <h2><span className="k">03</span>How to run it in class <span className="wn-h2sub">(~40 min)</span></h2>
      <div className="wn-steps">
        <div className="wn-step"><div className="when">before class</div><div className="what"><b>Play it through yourself first.</b> Open the project and serve every order once — a quick self-run covers everything you need to know before you're in front of the class.</div></div>
        <div className="wn-step"><div className="when">0-5 min</div><div className="what"><b>Set the scene.</b> Nonna's shop is in trouble; SliceBot opened across the street. "Every order we get right wins a customer back."</div></div>
        <div className="wn-step"><div className="when">5-35 min</div><div className="what"><b>They play; you circulate.</b> Each order teaches one idea, then tests it: cutting fair shares, comparing slices, topping a fraction of a set.</div></div>
        <div className="wn-step"><div className="when">during</div><div className="what"><b>Resist the urge to explain each concept ahead of time.</b> The lesson introduces every idea right before it's needed — your job is to encourage and nudge, not front-load.</div></div>
        <div className="wn-step"><div className="when">watch for</div><div className="what"><b>Step 5, comparing 1/4 and 1/8.</b> Many students guess 1/8 is bigger at first. The two pizzas side by side settle it, so let them look before you step in.</div></div>
        <div className="wn-step"><div className="when">last 5</div><div className="what"><b>The Fraction Cup test</b> is five quick questions, then a final review, and the payoff: the town queues back to Nonna's while SliceBot sits empty. A clean assessment moment with a real ending.</div></div>
      </div>

      <h2><span className="k">04</span>Quick answers</h2>
      <div className="wn-faq">
        <details open><summary>Do I need to be confident with maths?</summary><p>No. Every fraction is explained on screen with a picture before the student is asked to do it. You circulate, encourage, and check.</p></details>
        <details><summary>Which topics does it hit?</summary><p>Equal shares (halves and quarters), comparing unit fractions (down to eighths), a fraction of a set, and combining fractions into a whole. Core Grade 3 fractions.</p></details>
        <details><summary>What if a student finishes early?</summary><p>The lesson is self-paced; the back half, designing a signature pizza (half pepperoni, quarter mushroom, quarter olive) then the Fraction Cup test, keeps quicker students busy to the end.</p></details>
      </div>
    </>
  );
}

// ── The Robo's Big Day Out article (K-2 first-coding lesson) ───────────────
function RoboArticle() {
  return (
    <>
      <div className="wn-tldr">
        <h3>The 60-second version</h3>
        <ul>
          <li><span className="e">⏱️</span><div><b>12 steps, about 45 minutes, zero setup.</b> Open it in a room and go.</div></li>
          <li><span className="e">🧠</span><div><b>The very first coding ideas, in order:</b> events, sequencing, loops, then a first taste of decisions.</div></li>
          <li><span className="e">🤖</span><div><b>One rescue story carries it all:</b> Robo crashed on Earth, and your class codes the way home — rescuing four friends and rebuilding the rocket on the way.</div></li>
          <li><span className="e">🔊</span><div><b>Built for K-2 pre-readers.</b> Every step is read aloud automatically, so non-readers play independently.</div></li>
          <li><span className="e">🙌</span><div><b>You don't need to code.</b> The lesson teaches itself on screen; you just cheer them on.</div></li>
        </ul>
      </div>

      <h2><span className="k">01</span>What your class will build</h2>
      <p>The whole lesson is one story: a little robot crash-lands on Earth, and its spaceship breaks into pieces scattered across meadows, trees, and caves. Your students snap their first blocks together to walk Robo through each scene — collecting rocket parts, rescuing four stranded friends (Whiskers 🐱, Beep 🐶, Sparky 🐉, and Glimmer 🦄) — until the rocket is rebuilt and they blast off home. Their first block, their first sequence, and their first loop all happen inside the story, never as an exercise.</p>

      <Shot
        src="/robo/slide-1.webp"
        alt="Robo the little robot sits dazed in a meadow at dusk beside its crashed, smoking rocket"
        caption="Step 1 · Robo crashed on Earth — one block wakes him up"
        pins={[{ n: 1, x: "33%", y: "74%" }, { n: 2, x: "64%", y: "50%" }, { n: 3, x: "28%", y: "16%" }]}
        notes={[
          [1, "<b>The ship broke into pieces.</b> Each step of the lesson recovers a part — the nose cone, the engine, the fuel."],
          [2, "<b>Robo needs the class's help.</b> The first step is one single block: drag ⬆️ Move up under the green flag, tap Play, and Robo wakes."],
          [3, "<b>Home is far, far away.</b> The story slides set it up in under a minute — you don't have to explain anything."],
        ]}
      />

      <h2><span className="k">02</span>From one block to a real program</h2>
      <p>The steps escalate gently. First one block. Then three blocks in a row — and order suddenly matters. Then a climb of five identical moves, which is exactly when the lesson hands over the 🔁 repeat block: one loop does what five stacked blocks did. By the end they're using a first decision (IF the path is clear THEN move) and even typing a plain-English prompt so the AI paints a sticker onto their rocket.</p>

      <Shot
        src="/robo/slide-4.webp"
        alt="Robo holding a wrench beside the rebuilt rocket, surrounded by colorful paint cans and a dripping paintbrush"
        caption="Rebuilding the rocket — then painting it any way they like"
        pins={[{ n: 1, x: "38%", y: "34%" }, { n: 2, x: "60%", y: "52%" }, { n: 3, x: "89%", y: "58%" }]}
        notes={[
          [1, "<b>The parts they collected become the rocket.</b> Every maze solved is a piece recovered."],
          [2, "<b>Robo rebuilds it with them.</b> The rescued friends cheer from the sidelines — a big finish for 5-7 year olds."],
          [3, "<b>Then they paint it with AI.</b> A typed (or teacher-typed) description becomes real paint on their rocket."],
        ]}
      />

      <div className="wn-callout"><span className="e">💡</span><p><b>Why this works for K-2:</b> every puzzle is shaped so the new idea is the natural way through — five squares straight up practically begs for one repeat block. Kids don't get told about loops; they reach for one.</p></div>

      <h2><span className="k">03</span>How to run it in class <span className="wn-h2sub">(~45 min)</span></h2>
      <div className="wn-steps">
        <div className="wn-step"><div className="when">before class</div><div className="what"><b>Play it through yourself first.</b> Open the project and complete it — wherever a step shows the 🗝️ key icon you'll find the teacher answer and explanation, so self-practice covers everything you need to know.</div></div>
        <div className="wn-step"><div className="when">0-5 min</div><div className="what"><b>Let the story slides land.</b> Robo crashed; home is far away; the class is the hero. Open the room, share the play link.</div></div>
        <div className="wn-step"><div className="when">5-40 min</div><div className="what"><b>They play; you circulate.</b> Each step is read aloud automatically, so even pre-readers move at their own pace. The built-in hints handle most stalls.</div></div>
        <div className="wn-step"><div className="when">during</div><div className="what"><b>Resist the urge to explain each concept ahead of time.</b> The lesson introduces every idea right before it's needed — your job is to encourage and nudge, not front-load.</div></div>
        <div className="wn-step"><div className="when">watch for</div><div className="what"><b>"Spring Beep 🐶 free!" is the first loop.</b> Beep is five squares straight up. Some kids stack five ⬆️ blocks — great! Ask "is there a lazier way?" and let them find the 🔁 repeat block themselves.</div></div>
        <div className="wn-step"><div className="when">last 5</div><div className="what"><b>Blast off together.</b> The launch and the Big Party are the payoff — have a few students show their painted rockets and count the friends they rescued.</div></div>
      </div>

      <h2><span className="k">04</span>Quick answers</h2>
      <div className="wn-faq">
        <details open><summary>Do I need to know how to code?</summary><p>No. Every idea is taught on screen right before it's used, and each step's hints do the nudging. You circulate, encourage, and celebrate.</p></details>
        <details><summary>My students can't read yet — will it work?</summary><p>Yes, it's built for that. Instructions are spoken aloud automatically on every step, and the blocks use arrows and pictures, not words.</p></details>
        <details><summary>What if a student finishes early?</summary><p>The lesson is self-paced and the later steps (the dark-forest flashlight, powering the ship, the asteroid launch) are meaty enough to keep quick finishers busy. Early finishers also love replaying the rocket-painting step with a new design.</p></details>
      </div>
    </>
  );
}

const POSTS: Post[] = [
  {
    slug: "world-cup-shootout", category: "lesson", featured: true,
    title: "World Cup Shootout", date: "Jul 24, 2026", readTime: "4 min read", thumb: "🏆",
    cover: "/tiny/football/the-final.png",
    grade: "Grade 3-5 coding",
    projectId: "world-cup-penalties",
    summary: "Your Grade 3-5 coders code a football team's run to the World Cup, picking up variables, loops, events, and if/then/else without you writing a line of code.",
    Body: WorldCupArticle,
  },
  {
    slug: "robo-big-day-out", category: "lesson",
    title: "Robo's Big Day Out", date: "Aug 13, 2026", readTime: "4 min read", thumb: "🤖",
    cover: "/robo/slide-1.webp",
    grade: "K-2 coding",
    projectId: "robo-big-day-out",
    summary: "Your youngest coders (K-2) snap their first blocks together to get a crash-landed robot home: events, sequencing, loops, and a first decision, wrapped in a rescue story with four friends to save and an AI-painted rocket.",
    Body: RoboArticle,
  },
  {
    slug: "fraction-pizzeria", category: "lesson",
    title: "Fraction Pizzeria", date: "Jul 23, 2026", readTime: "4 min read", thumb: "🍕",
    cover: "/tiny/pizza/signature-pizza.jpg",
    grade: "Grade 3 maths",
    projectId: "pizza-fractions",
    summary: "Grade 3 fractions, made concrete: students run Nonna's pizzeria and solve every order by cutting and topping real pizzas. Halves, quarters, eighths, comparing them, and a fraction of a set.",
    Body: PizzaArticle,
  },
];

const WN_CSS = `
.wn{
  --s:var(--ctp-base); --s2:var(--ctp-mantle); --pg:var(--ctp-crust);
  --bd:var(--ctp-surface0); --hair:var(--ctp-surface0);
  --tx:var(--ctp-subtext1); --hd:#ffffff; --mt:var(--ctp-subtext0); --ft:var(--ctp-overlay1);
  --mv:var(--ctp-mauve); --bl:var(--ctp-blue); --gr:var(--ctp-green); --yl:var(--ctp-yellow); --rd:var(--ctp-red); --pc:var(--ctp-peach); --pk:var(--snap-pink);
  --mv-s:color-mix(in srgb,var(--ctp-mauve) 16%, var(--s)); --bl-s:color-mix(in srgb,var(--ctp-blue) 15%, var(--s));
  --gr-s:color-mix(in srgb,var(--ctp-green) 16%, var(--s)); --yl-s:color-mix(in srgb,var(--ctp-yellow) 16%, var(--s));
  --rd-s:color-mix(in srgb,var(--ctp-red) 15%, var(--s)); --pc-s:color-mix(in srgb,var(--ctp-peach) 16%, var(--s));
  --sh:0 1px 2px rgba(0,0,0,.28); --sh2:0 2px 4px rgba(0,0,0,.18),0 14px 32px -14px rgba(0,0,0,.5); --glow:0 6px 20px color-mix(in srgb,var(--mv) 40%, transparent);
  background:var(--pg); color:var(--tx); line-height:1.55;
}
html[data-theme="light"] .wn{ --s:#ffffff; --s2:#f5f6fa; --pg:#eff1f5; --bd:#e6e4f0; --hair:#f0eef8; --tx:#4c4f69; --hd:#292a3b; --mt:#7c7f93; --ft:#9ca0b0; --sh:0 1px 2px rgba(41,42,59,.06),0 1px 3px rgba(41,42,59,.05); --sh2:0 2px 4px rgba(41,42,59,.05),0 12px 28px -12px rgba(41,42,59,.16); }
.wn ::selection{ background:color-mix(in srgb,var(--mv) 24%, transparent); }
.wn *{ box-sizing:border-box; }
.wn h1,.wn h2,.wn h3{ color:var(--hd); margin:0; letter-spacing:-.02em; text-wrap:balance; }
.wn-wrap{ max-width:1060px; margin:0 auto; padding:26px 20px 80px; }
.wn-btn{ display:inline-flex; align-items:center; gap:8px; padding:10px 16px; border-radius:12px; font-weight:600; font-size:13.5px; cursor:pointer; border:none; transition:transform .12s, box-shadow .15s, background .15s; }
.wn-primary{ background:var(--mv); color:#fff; box-shadow:var(--glow); } .wn-primary:hover{ transform:translateY(-1px); }
.wn-ghost{ background:var(--s2); color:var(--hd); border:1px solid var(--bd); } .wn-ghost:hover{ border-color:var(--mv); color:var(--mv); }
.wn-tag{ display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:700; letter-spacing:.03em; white-space:nowrap; }
.wn-tag.lesson{ background:var(--mv-s); color:var(--mv); } .wn-tag.feature{ background:var(--bl-s); color:var(--bl); } .wn-tag.improve{ background:var(--gr-s); color:var(--gr); } .wn-tag.fix{ background:var(--pc-s); color:var(--pc); }

.wn-boardhead{ display:flex; align-items:flex-end; justify-content:space-between; gap:16px; margin-bottom:20px; flex-wrap:wrap; }
.wn-boardhead h1{ font-size:29px; font-weight:800; } .wn-boardhead p{ margin:6px 0 0; color:var(--mt); font-size:14.5px; max-width:54ch; }
.wn-unreadpill{ display:inline-flex; align-items:center; gap:7px; padding:7px 13px; border-radius:999px; background:var(--rd-s); color:var(--rd); font-weight:600; font-size:12.5px; white-space:nowrap; }
.wn-unreadpill .d{ width:7px; height:7px; border-radius:50%; background:var(--rd); }
.wn-unreadpill.done{ background:var(--gr-s); color:var(--gr); } .wn-unreadpill.done .d{ background:var(--gr); }

.wn-feature{ display:grid; grid-template-columns:1.05fr 1fr; border:1px solid var(--bd); border-radius:22px; overflow:hidden; background:var(--s); box-shadow:var(--sh2); margin-bottom:26px; cursor:pointer; transition:box-shadow .2s; }
.wn-feature:hover{ box-shadow:0 10px 30px -10px color-mix(in srgb,var(--mv) 30%, transparent), var(--sh2); }
.wn-cover{ position:relative; min-height:260px; overflow:hidden; background:var(--s2); }
.wn-coverimg{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
.wn-cbadge{ position:absolute; top:14px; left:14px; background:rgba(17,17,27,.7); color:#fff; padding:5px 11px; border-radius:999px; font-size:10.5px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; }
.wn-featbody{ padding:26px; display:flex; flex-direction:column; gap:0; }
.wn-feattop{ display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:10px; }
.wn-feattop h2{ flex:1; display:flex; align-items:center; gap:8px; }
.wn-acktick{ display:inline-flex; align-items:center; justify-content:center; width:20px; height:20px; border-radius:50%; background:var(--gr-s); color:var(--gr); font-size:12px; font-weight:800; flex-shrink:0; cursor:default; } .wn-feattop .wn-tag{ flex-shrink:0; margin-top:3px; }
.wn-featbody h2{ font-size:23px; font-weight:800; margin:0; line-height:1.2; }
.wn-deck{ color:var(--tx); font-size:14.5px; margin:0; }
.wn-meta{ display:flex; align-items:center; gap:9px; color:var(--ft); font-size:12.5px; margin-top:16px; }
.wn-meta i{ width:3px; height:3px; border-radius:50%; background:var(--ft); }
.wn-ctarow{ margin-top:16px; display:flex; align-items:center; gap:12px; flex-wrap:wrap; }

.wn-feedlabel{ display:flex; align-items:center; gap:10px; margin:6px 2px 14px; }
.wn-feedlabel span{ font-size:11px; letter-spacing:.12em; text-transform:uppercase; color:var(--ft); font-weight:600; } .wn-line{ flex:1; height:1px; background:var(--bd); }
.wn-feed{ display:flex; flex-direction:column; gap:12px; }
.wn-post{ display:grid; grid-template-columns:auto 1fr auto; gap:15px; align-items:center; padding:16px 18px; background:var(--s); border:1px solid var(--bd); border-radius:16px; box-shadow:var(--sh); cursor:pointer; transition:box-shadow .15s, border-color .15s, transform .12s; }
.wn-post:hover{ box-shadow:var(--sh2); border-color:var(--mv); transform:translateY(-1px); }
.wn-post.unread{ border-left:3px solid var(--mv); }
.wn-thumb{ width:52px; height:52px; border-radius:12px; display:grid; place-items:center; font-size:24px; }
.wn-postcover{ width:132px; height:84px; border-radius:12px; overflow:hidden; flex-shrink:0; position:relative; background:var(--s2); display:grid; place-items:center; }
.wn-thumbemoji{ font-size:30px; }
.wn-thumb.lesson{ background:var(--mv-s); } .wn-thumb.feature{ background:var(--bl-s); } .wn-thumb.improve{ background:var(--gr-s); } .wn-thumb.fix{ background:var(--pc-s); }
.wn-postmain h3{ font-size:15.5px; font-weight:700; margin:0 0 3px; display:flex; align-items:center; gap:9px; }
.wn-new{ font-size:9.5px; letter-spacing:.06em; background:var(--rd); color:#fff; padding:2px 6px; border-radius:6px; font-weight:800; }
.wn-postmain p{ margin:0; color:var(--mt); font-size:13px; }
.wn-side{ text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:6px; white-space:nowrap; }
.wn-side small{ color:var(--ft); font-size:11.5px; }
.wn-status{ display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:600; padding:3px 9px; border-radius:999px; }
.wn-status.acked{ background:var(--gr-s); color:var(--gr); } .wn-status.new{ background:var(--mv-s); color:var(--mv); }
.wn-foot{ text-align:center; color:var(--ft); font-size:12px; margin-top:34px; }

.wn-article{ max-width:760px; }
.wn-back{ display:inline-flex; align-items:center; gap:7px; color:var(--mt); font-size:13px; font-weight:600; margin-bottom:22px; background:none; border:none; cursor:pointer; } .wn-back:hover{ color:var(--mv); }
.wn-arthero .wn-tag{ margin-bottom:16px; }
.wn-arthero h1{ font-size:38px; line-height:1.1; font-weight:800; margin:0 0 14px; }
.wn-arthero .wn-deck{ font-size:18px; line-height:1.5; margin:0 0 20px; }
.wn-artmeta{ display:flex; align-items:center; gap:11px; padding:14px 0; border-top:1px solid var(--bd); border-bottom:1px solid var(--bd); margin-bottom:8px; }
.wn-avatar{ width:36px; height:36px; border-radius:50%; background:linear-gradient(135deg,var(--bl),var(--mv)); color:#fff; display:grid; place-items:center; font-weight:700; font-size:12px; flex-shrink:0; }
.wn-artmeta b{ color:var(--hd); font-size:13.5px; } .wn-artmeta small{ color:var(--ft); font-size:12px; display:block; }
.wn-comingsoon{ margin:30px 0; padding:20px; border:1px dashed var(--bd); border-radius:14px; color:var(--mt); font-size:14.5px; }

.wn-article h2{ font-size:23px; font-weight:800; margin:40px 0 6px; } .wn-article h2 .k{ color:var(--mv); font-size:14px; font-weight:700; margin-right:9px; } .wn-h2sub{ font-weight:400; color:var(--ft); font-size:16px; }
.wn-article > p{ font-size:16.5px; line-height:1.72; margin:14px 0; color:var(--tx); } .wn-article b{ color:var(--hd); font-weight:600; }
.wn-tldr{ background:linear-gradient(180deg, var(--mv-s), transparent 140%); border:1px solid var(--bd); border-radius:18px; padding:22px 24px; margin:26px 0; }
.wn-tldr h3{ font-size:12.5px; letter-spacing:.1em; text-transform:uppercase; color:var(--mv); margin:0 0 14px; }
.wn-tldr ul{ list-style:none; margin:0; padding:0; display:grid; gap:11px; } .wn-tldr li{ display:flex; gap:12px; align-items:flex-start; font-size:15px; } .wn-tldr li .e{ font-size:19px; flex-shrink:0; } .wn-tldr b{ color:var(--hd); }

.wn-fig{ margin:30px 0; }
.wn-shot{ border:1px solid var(--bd); border-radius:16px; overflow:hidden; box-shadow:var(--sh2); background:var(--s); }
.wn-shotimg{ position:relative; line-height:0; } .wn-shotimg picture{ display:block; } .wn-img{ display:block; width:100%; height:auto; }
.wn-imgcap{ position:absolute; left:14px; bottom:14px; background:rgba(17,17,27,.72); color:#fff; padding:7px 13px; border-radius:999px; font-size:12.5px; font-weight:600; max-width:82%; line-height:1.3; }
.wn-pin{ position:absolute; width:24px; height:24px; border-radius:50%; background:var(--mv); color:#fff; display:grid; place-items:center; font-weight:700; font-size:12px; box-shadow:0 3px 10px color-mix(in srgb,var(--mv) 50%, transparent), 0 0 0 4px color-mix(in srgb,var(--mv) 22%, transparent); z-index:3; }
.wn-shot figcaption{ display:grid; gap:8px; padding:14px 16px; background:var(--s2); border-top:1px solid var(--bd); }
.wn-an{ display:flex; gap:10px; align-items:flex-start; font-size:13.5px; color:var(--tx); } .wn-an .n{ width:20px; height:20px; border-radius:50%; background:var(--mv); color:#fff; font-size:11px; font-weight:700; display:grid; place-items:center; flex-shrink:0; margin-top:1px; } .wn-an b{ color:var(--hd); }
.wn-callout{ display:flex; gap:13px; padding:16px 18px; border-radius:14px; background:var(--bl-s); border:1px solid color-mix(in srgb,var(--bl) 22%, var(--bd)); margin:24px 0; align-items:flex-start; } .wn-callout .e{ font-size:22px; } .wn-callout p{ margin:0; font-size:14.5px; color:var(--tx); } .wn-callout b{ color:var(--hd); }
.wn-steps{ display:grid; gap:2px; margin:20px 0; border:1px solid var(--bd); border-radius:14px; overflow:hidden; }
.wn-step{ display:grid; grid-template-columns:90px 1fr; gap:16px; padding:15px 18px; background:var(--s); align-items:baseline; } .wn-step + .wn-step{ border-top:1px solid var(--hair); } .wn-step .when{ font-size:12px; color:var(--mv); font-weight:600; } .wn-step .what{ font-size:14.5px; color:var(--tx); } .wn-step .what b{ color:var(--hd); }
.wn-whatsnew{ display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:20px 0; }
.wn-nw{ display:flex; gap:12px; padding:15px 16px; background:var(--s); border:1px solid var(--bd); border-radius:14px; align-items:flex-start; box-shadow:var(--sh); } .wn-nw .e{ font-size:24px; } .wn-nw b{ color:var(--hd); font-size:14px; display:block; margin-bottom:2px; } .wn-nw p{ margin:0; font-size:13px; color:var(--mt); }
.wn-faq{ display:grid; gap:8px; margin:18px 0; }
.wn-faq details{ background:var(--s); border:1px solid var(--bd); border-radius:12px; } .wn-faq summary{ list-style:none; cursor:pointer; padding:14px 16px; font-weight:600; color:var(--hd); font-size:14.5px; display:flex; justify-content:space-between; align-items:center; } .wn-faq summary::-webkit-details-marker{ display:none; } .wn-faq summary::after{ content:"+"; color:var(--mv); font-size:20px; } .wn-faq details[open] summary::after{ content:"\\2212"; } .wn-faq p{ margin:0; padding:0 16px 15px; color:var(--tx); font-size:14px; line-height:1.6; }
.wn-ack{ margin:44px 0 10px; border-radius:20px; padding:30px; text-align:center; background:radial-gradient(120% 130% at 50% -10%, var(--mv-s), var(--s) 78%); border:1px solid var(--bd); box-shadow:var(--sh2); }
.wn-ack h3{ font-size:21px; font-weight:800; margin:0 0 6px; } .wn-ack p{ margin:0 auto 18px; color:var(--mt); max-width:46ch; font-size:14.5px; }
.wn-primary.big{ padding:13px 24px; font-size:15px; }
.wn-ackrow{ display:flex; gap:12px; justify-content:center; flex-wrap:wrap; } .wn-done{ display:none; align-items:center; justify-content:center; gap:10px; color:var(--gr); font-weight:700; font-size:16px; }
.wn-ack.is-done .wn-ackrow-wrap{ display:none; } .wn-ack.is-done .wn-done{ display:inline-flex; } .wn-ack.is-done{ background:radial-gradient(120% 130% at 50% -10%, var(--gr-s), var(--s) 78%); }

@media (max-width:720px){ .wn-feature{ grid-template-columns:1fr; } .wn-post{ grid-template-columns:auto 1fr; } .wn-side{ grid-column:2; flex-direction:row; align-items:center; } .wn-whatsnew{ grid-template-columns:1fr; } .wn-step{ grid-template-columns:1fr; gap:4px; } .wn-arthero h1{ font-size:30px; } }
`;
