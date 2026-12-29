import type { NpcId } from './npcs.ts'

export interface StoryChapter {
  id: string
  chapterLabel: string
  title: string
  atmosphere: string
  narrative: string
  hanaWhisper: string
}

export interface TechSummaryItem {
  name: string
  role: string
}

export interface NpcStorySpec {
  npcId: NpcId
  storyTitle: string
  badge: string
  fictionalDisclaimer: string
  chapters: StoryChapter[]
  techSummary: {
    heading: string
    note: string
    items: TechTradeoffFreeItem[]
  }
}

type TechTradeoffFreeItem = TechSummaryItem

export const NPC_STORIES: Partial<Record<NpcId, NpcStorySpec>> = {
  hana: {
    npcId: 'hana',
    storyTitle: 'The Day Success Broke the System',
    badge: 'Fictional Fantasy Tale · Sakura Tea House',
    fictionalDisclaimer:
      'Fictional Story Note: The company, festival surge, and events below are fictionalized to illustrate how Vipul approaches modern software architecture. Technologies are presented as proposed design solutions, not claims of real production metrics.',
    chapters: [
      {
        id: 'ch-1',
        chapterLabel: 'Chapter I',
        title: 'The City of Ten Thousand Lanterns',
        atmosphere: 'Warm lantern light glows against the shoji screen as Hana pours fresh sencha.',
        narrative:
          'Long ago in a bustling digital guild, a fictional commerce platform hummed peacefully with 10,000 records. Overnight, festival fame brought millions of visitors. Pages froze, MySQL tables groaned under heavy queries, and the Java and Spring Boot services began timing out. While panic swept the hall, one developer—Vipul—stayed calm, poured a quiet cup of tea, and opened the system logs.',
        hanaWhisper: 'Even the strongest bridge trembles when ten thousand footsteps arrive at once.',
      },
      {
        id: 'ch-2',
        chapterLabel: 'Chapter II',
        title: 'Listening to the Bottlenecks',
        atmosphere: 'Sakura petals drift past the veranda while the lantern flame steadies.',
        narrative:
          'Instead of guessing, Vipul traced every slow request from the React storefront down to the database. He uncovered the truth: unindexed MySQL searches were scanning millions of rows on every click, popular catalog pages lacked a memory cache, and synchronous email tasks were trapping HTTP threads. The platform was not broken by failure—it was buckling under its own success.',
        hanaWhisper: 'A wise builder listens to the river before reshaping its banks.',
      },
      {
        id: 'ch-3',
        chapterLabel: 'Chapter III',
        title: 'Crafting a Smarter Architecture',
        atmosphere: 'Hana traces a calm circle on the wooden counter, linking four tea cups in harmony.',
        narrative:
          'Vipul sketched a calmer blueprint. He proposed indexing MySQL for swift lookups and placing Redis in front as a fast memory shield for hot reads. Heavy background work—confirmations, invoices, and alerts—would flow asynchronously through Kafka or RabbitMQ, freeing Spring Boot threads to answer visitors instantly while React handled retries gracefully.',
        hanaWhisper: 'When each part carries only its own weight, the whole city breathes again.',
      },
      {
        id: 'ch-4',
        chapterLabel: 'Chapter IV',
        title: 'From Containers to the Clouds',
        atmosphere: 'Evening mist rises over the distant mountain peaks beyond the tea house.',
        narrative:
          'To prepare the guild for future surges, Vipul envisioned packaging each Spring Boot and React service cleanly inside Docker containers, orchestrated by Kubernetes for automated cloud scalability. No single server would ever stand alone against a storm again—new instances could rise effortlessly as traffic swelled, and rest quietly when the night grew still.',
        hanaWhisper: 'True strength is not rigidity, but the grace to grow when called.',
      },
      {
        id: 'ch-5',
        chapterLabel: 'Chapter V',
        title: 'The Festival Load Test',
        atmosphere: 'Golden twilight fills Sakura Village as the tale reaches its serene conclusion.',
        narrative:
          'Under twilight lanterns, the guild ran a simulated festival load test against the redesigned architecture. Requests surged like lantern-lit rivers—and the platform held steady, smooth and unhurried. Vipul closed his notebook with a quiet smile. Great engineering is never about fighting chaos louder; it is about designing with empathy, clarity, and foresight before the flood arrives.',
        hanaWhisper: 'May you build systems that welcome every success with quiet grace.',
      },
    ],
    techSummary: {
      heading: 'Proposed Architecture Summary (Fictional Scenario)',
      note: 'Technologies featured as proposed solutions in this story:',
      items: [
        { name: 'Java & Spring Boot', role: 'Core REST APIs & resilient backend services' },
        { name: 'React', role: 'Responsive storefront & graceful retry UX' },
        { name: 'MySQL', role: 'Indexed relational storage for millions of records' },
        { name: 'Redis', role: 'High-speed caching shield for hot reads' },
        { name: 'Kafka / RabbitMQ', role: 'Asynchronous messaging for background tasks' },
        { name: 'Docker & Kubernetes', role: 'Containerized cloud scalability & orchestration' },
      ],
    },
  },
  ren: {
    npcId: 'ren',
    storyTitle: 'The Voyage of a Thousand Reservations',
    badge: 'Fictional Fantasy Tale · Adventure Harbor',
    fictionalDisclaimer:
      'Fictional Story Note: This travel platform and its reservation incidents are fictionalized to illustrate Vipul’s approach to full-stack reliability. Technologies are presented as proposed design solutions, not claims of real production metrics.',
    chapters: [
      {
        id: 'ren-ch-1',
        chapterLabel: 'Chapter I',
        title: 'Storm on the Booking Pier',
        atmosphere: 'Harbor lanterns shimmer across the dark bay as Captain Ren leans against the pier rail.',
        narrative:
          'Welcome to Adventure Harbor, traveler. Let me tell you of a fictional travel guild whose booking port carried thousands of journeys a day. Suddenly, trouble struck: passengers paid for their passage, yet duplicate reservations appeared—or tickets showed conflicting statuses. Amid the confusion, one developer—Vipul—stepped onto the pier, determined to trace why the harbor’s ledger was drifting off course.',
        hanaWhisper: 'A ship with two rudders never reaches a single port.',
      },
      {
        id: 'ren-ch-2',
        chapterLabel: 'Chapter II',
        title: 'Tracing the Double Wake',
        atmosphere: 'Gentle waves lap against the moored wasen boat beneath the twilight sky.',
        narrative:
          'Vipul followed a single reservation from the React and TypeScript booking screen through the REST API into the Java and Spring Boot backend. He saw what happened when a traveler’s connection flickered: the frontend retried the request, and without an idempotency guard or transaction boundary, MySQL saved two separate bookings while concurrent threads raced each other over ticket statuses.',
        hanaWhisper: 'When two tides collide without a lock, even calm water turns treacherous.',
      },
      {
        id: 'ren-ch-3',
        chapterLabel: 'Chapter III',
        title: 'Charting a Reliable Course',
        atmosphere: 'Ren unrolls a weathered sea chart beside the glowing harbor beacon.',
        narrative:
          'To steady the fleet, Vipul redesigned the REST contract. Each checkout in React and TypeScript carried a unique idempotency key. On the Spring Boot server, JWT authentication and RBAC verified every caller’s role and permissions, while strict API validation and clear error handling caught bad payloads early before they could ever reach the database.',
        hanaWhisper: 'Clear signals at the harbor gate keep every voyage safe inside.',
      },
      {
        id: 'ren-ch-4',
        chapterLabel: 'Chapter IV',
        title: 'Anchored in Transactions',
        atmosphere: 'Warm lantern light reflects across the quiet wooden dock.',
        narrative:
          'Inside the Java service layer, Vipul wrapped booking creation and seat allocation in atomic MySQL transactions backed by unique database constraints. Even when two concurrent requests arrived in the exact same instant, MySQL enforced order—committing once, rolling back cleanly on conflict, and returning the confirmed ticket instead of a phantom duplicate.',
        hanaWhisper: 'An anchor holds not by luck, but by how deeply it is set.',
      },
      {
        id: 'ren-ch-5',
        chapterLabel: 'Chapter V',
        title: 'Calm Waters Under Concurrent Skies',
        atmosphere: 'Starlight settles over the bay as the harbor beacon shines steadily.',
        narrative:
          'Before reopening the pier, Vipul ran a simulated concurrency test, sending waves of overlapping reservations at once. Every ticket settled cleanly—no duplicates, no mixed statuses, only steady, predictable responses. Anyone can sail on a calm morning, but true engineering craft is building a vessel that keeps its course when a thousand voyages arrive at once.',
        hanaWhisper: 'Fair winds to you, traveler—build systems worthy of the open sea.',
      },
    ],
    techSummary: {
      heading: 'Proposed Architecture Summary (Fictional Scenario)',
      note: 'Technologies featured as proposed solutions in this story:',
      items: [
        { name: 'React & TypeScript', role: 'Type-safe booking UI & retry-safe idempotency keys' },
        { name: 'Java & Spring Boot', role: 'REST API design, validation & error handling' },
        { name: 'MySQL Transactions', role: 'Atomic commits & unique constraints for consistency' },
        { name: 'Concurrency & Idempotency', role: 'Duplicate-free retries under parallel requests' },
        { name: 'JWT & RBAC', role: 'Stateless authentication & role-based access control' },
      ],
    },
  },
  kuro: {
    npcId: 'kuro',
    storyTitle: 'The Kingdom of a Thousand Reports',
    badge: 'Fictional Fantasy Tale · Engineering Garden',
    fictionalDisclaimer:
      'Fictional Story Note: This kingdom’s guilds and reporting challenges are fictionalized to illustrate Vipul’s approach to maintainable backend architecture. Technologies are presented as proposed design solutions, not claims of real production metrics.',
    chapters: [
      {
        id: 'kuro-ch-1',
        chapterLabel: 'Chapter I',
        title: 'The Hall of Tangled Scrolls',
        atmosphere: 'Bamboo chimes echo across raked gravel beside the garden stream.',
        narrative:
          'Consider a fictional merchant kingdom where every guild—treasury, logistics, and trade—built its own report exporter. Soon, a thousand fragile scrolls existed, each duplicating logic and querying the same tables differently. Whenever a rule changed, maintainers hunted through tangled code. Observing the chaos, one architect—Vipul—sat beside the garden pond and began sketching a calmer order.',
        hanaWhisper: 'When every hall carves its own aqueduct, the garden floods.',
      },
      {
        id: 'kuro-ch-2',
        chapterLabel: 'Chapter II',
        title: 'Listening to the Guilds',
        atmosphere: 'Kuro aligns five smooth stones along a single calm line.',
        narrative:
          'Rather than rewriting everything alone, Vipul met with leads from each department to map what their exports truly shared: gathering, formatting, and delivery. He saw why the system felt brittle—business rules were mixed with file formatting, and heavy SQL queries repeated full scans on every click. Clarity required separation before writing a single line of code.',
        hanaWhisper: 'Simplicity begins when you hear what every guild truly needs.',
      },
      {
        id: 'kuro-ch-3',
        chapterLabel: 'Chapter III',
        title: 'Clean Boundaries in Spring Boot',
        atmosphere: 'Sunlight filters through maple leaves onto the stone waterwheel.',
        narrative:
          'Vipul designed a unified reporting core in Java and Spring Boot. He drew clean service boundaries: one layer fetched domain data, reusable components handled filtering, pagination, and formatting, and a shared engine served every guild. New report types no longer meant cloning old code—teams composed existing building blocks into a single, predictable pipeline.',
        hanaWhisper: 'A well-jointed bridge carries many travelers without bending.',
      },
      {
        id: 'kuro-ch-4',
        chapterLabel: 'Chapter IV',
        title: 'Swift Queries and Async Scrolls',
        atmosphere: 'Water spills cleanly from the bamboo spout into mossy stone.',
        narrative:
          'Next, Vipul refined performance and responsiveness. Through careful SQL optimization—indexing key columns and selecting only required projections—each query grew lean. For massive multi-guild exports, he added asynchronous report generation: users requested a scroll, received an immediate acknowledgment, and collected the finished file once background workers completed the heavy assembly.',
        hanaWhisper: 'Never make a traveler wait while scribes ink a thousand pages.',
      },
      {
        id: 'kuro-ch-5',
        chapterLabel: 'Chapter V',
        title: 'Harmony Across the Realm',
        atmosphere: 'Lanterns flicker along the garden bridge as evening settles.',
        narrative:
          'Alongside the department engineers, Vipul validated the new architecture under realistic multi-guild workloads. Reports generated cleanly in the background, shared components behaved consistently, and adding a fresh export felt effortless. Great engineering is quiet like this garden: clear boundaries, reusable craft, and systems built to endure.',
        hanaWhisper: 'May your designs flow like clear water—modular and easy to tend.',
      },
    ],
    techSummary: {
      heading: 'Proposed Architecture Summary (Fictional Scenario)',
      note: 'Technologies and patterns featured as proposed solutions in this story:',
      items: [
        { name: 'Java & Spring Boot', role: 'Modular reporting core & unified export pipeline' },
        { name: 'Clean Service Boundaries', role: 'Separated data fetching, formatting & delivery' },
        { name: 'Reusable Components', role: 'Shared filtering, pagination & template engine' },
        { name: 'SQL Optimization', role: 'Indexed lookups & lean column projections' },
        { name: 'Async Report Generation', role: 'Non-blocking background workers for large exports' },
      ],
    },
  },
}
