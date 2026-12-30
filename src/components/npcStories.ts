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
  airi: {
    npcId: 'airi',
    storyTitle: 'The Machine That Learned to Listen',
    badge: 'Fictional Fantasy Tale · AI Research Sanctuary',
    fictionalDisclaimer:
      'Fictional Story Note: This sanctuary’s oracle and knowledge archive are fictionalized to illustrate Vipul’s approach to AI-integrated architecture. Technologies are presented as proposed design solutions, not claims of real production metrics.',
    chapters: [
      {
        id: 'airi-ch-1',
        chapterLabel: 'Chapter I',
        title: 'The Oracle That Spoke in Riddles',
        atmosphere:
          'Starlit runes shimmer across the sanctuary dome as Airi greets you beside the crystal observatory.',
        narrative:
          'In a fictional knowledge sanctuary, scholars built an AI assistant to guide travelers through vast archives. Yet whenever someone asked a question, the oracle replied with confident, irrelevant riddles—missing the true meaning entirely. Frustrated seekers turned away, and the scholars feared their creation could never understand. Hearing their plight, one engineer—Vipul—stepped beneath the observatory runes to listen.',
        hanaWhisper: 'An oracle that speaks before it listens only echoes the wind.',
      },
      {
        id: 'airi-ch-2',
        chapterLabel: 'Chapter II',
        title: 'Finding the Missing Context',
        atmosphere: 'Airi tilts a glowing astrolabe, revealing tangled threads of unindexed starlight.',
        narrative:
          'Vipul collaborated with the sanctuary’s archivists to trace a question from the React and TypeScript interface into the backend. He discovered the flaw: raw prompts were sent straight to AI APIs without context retrieval, while documents sat unstructured and scattered. The assistant was not foolish—it was simply blindfolded, unable to locate the right knowledge before speaking.',
        hanaWhisper: 'Even the brightest mind wanders when the library has no index.',
      },
      {
        id: 'airi-ch-3',
        chapterLabel: 'Chapter III',
        title: 'Structuring the Living Archive',
        atmosphere: 'Runes align in crisp geometric rings above the obsidian table.',
        narrative:
          'Instead of tweaking prompts blindly, Vipul redesigned the foundation. He organized the sanctuary’s lore into structured documents inside MongoDB, enriching records with clear metadata and topics. He then crafted a context retrieval step that gathered only relevant passages before calling the AI APIs—giving the assistant focused, trustworthy ground to stand on.',
        hanaWhisper: 'Wisdom grows when memory is structured, not merely stored.',
      },
      {
        id: 'airi-ch-4',
        chapterLabel: 'Chapter IV',
        title: 'A Steady Voice in Spring Boot',
        atmosphere: 'Teal lantern light pulses steadily along the sanctuary’s stone pillars.',
        narrative:
          'To connect everything reliably, Vipul built a resilient Java and Spring Boot backend. It orchestrated context retrieval, handled AI API timeouts gracefully, and shaped clean, predictable responses for the React and TypeScript interface. Seekers saw clear answers with transparent sources—and when knowledge was missing, the assistant admitted it honestly.',
        hanaWhisper: 'Honest clarity builds more trust than a thousand clever guesses.',
      },
      {
        id: 'airi-ch-5',
        chapterLabel: 'Chapter V',
        title: 'The Sanctuary Listens',
        atmosphere: 'A quiet constellation settles overhead as the observatory chimes softly.',
        narrative:
          'Alongside the scholars, Vipul validated the redesigned assistant against tricky, ambiguous questions. Time after time, it retrieved the right context from MongoDB and answered with calm precision. True AI craft, Vipul reminded the sanctuary, is never magic alone—it is thoughtful retrieval, structured data, and dependable engineering.',
        hanaWhisper: 'May every system you build listen deeply before it speaks.',
      },
    ],
    techSummary: {
      heading: 'Proposed Architecture Summary (Fictional Scenario)',
      note: 'Technologies and patterns featured as proposed solutions in this story:',
      items: [
        { name: 'React & TypeScript', role: 'Clean conversational UI & typed response handling' },
        { name: 'Java & Spring Boot', role: 'Reliable backend orchestration & AI API integration' },
        { name: 'AI APIs', role: 'Context-grounded reasoning & honest fallback responses' },
        { name: 'MongoDB', role: 'Structured knowledge documents & metadata indexing' },
        { name: 'Context Retrieval', role: 'Relevant passage lookup before prompt assembly' },
      ],
    },
  },
  sora: {
    npcId: 'sora',
    storyTitle: 'The Gate That Opened for Everyone',
    badge: 'Fictional Fantasy Tale · Hidden Bamboo Trail',
    fictionalDisclaimer:
      'Fictional Story Note: This kingdom’s shared platform and guild boundaries are fictionalized to illustrate Vipul’s approach to application security and tenant isolation. Technologies are presented as proposed design solutions, not claims of real production metrics.',
    chapters: [
      {
        id: 'sora-ch-1',
        chapterLabel: 'Chapter I',
        title: 'Shadows in the Shared Archive',
        atmosphere: 'Fireflies drift through tall bamboo as Sora speaks beside the mossy shrine.',
        narrative:
          'In a fictional kingdom, many guilds shared one bustling digital hall. Yet one misty morning, stewards opened their ledgers and gasped—they could see private scrolls belonging to rival guilds. No intruder had broken the outer wall; the gate inside simply trusted every visitor too easily. Seeking quiet truth, one guardian—Vipul—stepped onto the bamboo trail to investigate.',
        hanaWhisper: 'A lantern without a shutter reveals every room to passing eyes.',
      },
      {
        id: 'sora-ch-2',
        chapterLabel: 'Chapter II',
        title: 'Tracing the Unchecked Path',
        atmosphere: 'Sora parts two swaying bamboo leaves, revealing a narrow stone path.',
        narrative:
          'Vipul met with guild stewards and traced requests through the Java and Spring Boot services. He saw the subtle danger: endpoints checked whether a visitor was signed in, yet never verified which guild they belonged to or whether their role permitted the action. Worse still, broad queries returned records without filtering by guild ownership.',
        hanaWhisper: 'Knowing a name is not enough; you must know which door is theirs.',
      },
      {
        id: 'sora-ch-3',
        chapterLabel: 'Chapter III',
        title: 'Seals of Trust with Spring Security',
        atmosphere: 'Amber shrine light glints across twin stone kitsune guardians.',
        narrative:
          'With clear engineering judgement, Vipul rebuilt the gate using Spring Security. Every request carried a signed JWT carrying both identity and guild membership. Using RBAC, he enforced strict role-based rules at every boundary—ensuring apprentices, stewards, and elders could only invoke actions meant for their station.',
        hanaWhisper: 'A true seal speaks softly, yet no counterfeit can cross its threshold.',
      },
      {
        id: 'sora-ch-4',
        chapterLabel: 'Chapter IV',
        title: 'Scoped Queries and Watchful Ledgers',
        atmosphere: 'Cool mountain mist curls quietly around the shrine’s wooden eaves.',
        narrative:
          'Vipul knew gates alone were not enough; isolation had to reach the data itself. He updated every repository with strict SQL query scoping so each query filtered by the caller’s verified guild identity. Alongside it, he added audit logging—recording who accessed or changed sensitive scrolls, and when—turning blind spots into clear accountability.',
        hanaWhisper: 'Even in deep forest, footsteps leave a trail for wise keepers.',
      },
      {
        id: 'sora-ch-5',
        chapterLabel: 'Chapter V',
        title: 'The Quiet Boundary Holds',
        atmosphere: 'Golden fireflies rise above the bamboo canopy as night settles.',
        narrative:
          'Together with the stewards, Vipul tested the hardened platform against cross-guild requests and mismatched roles. Every unauthorized reach was cleanly refused, each audit entry recorded, and every guild saw only its own scrolls. True security is never loud—it is disciplined craft, layered defense, and respect for every boundary.',
        hanaWhisper: 'May every gate you build welcome rightful guests and guard the rest.',
      },
    ],
    techSummary: {
      heading: 'Proposed Architecture Summary (Fictional Scenario)',
      note: 'Technologies and patterns featured as proposed solutions in this story:',
      items: [
        { name: 'Java & Spring Boot', role: 'Core backend services & clean security boundaries' },
        { name: 'Spring Security & JWT', role: 'Stateless authentication & signed guild claims' },
        { name: 'RBAC', role: 'Role-based access control across endpoints' },
        { name: 'SQL Query Scoping', role: 'Strict tenant-isolated database filtering' },
        { name: 'Audit Logging', role: 'Traceable records of sensitive access & changes' },
      ],
    },
  },
  takeshi: {
    npcId: 'takeshi',
    storyTitle: 'The Library of Unreadable Scrolls',
    badge: 'Fictional Fantasy Tale · Mountain Training Grounds',
    fictionalDisclaimer:
      'Fictional Story Note: This kingdom’s document library and scroll workflows are fictionalized to illustrate Vipul’s approach to resilient backend processing. Technologies are presented as proposed design solutions, not claims of real production metrics.',
    chapters: [
      {
        id: 'takeshi-ch-1',
        chapterLabel: 'Chapter I',
        title: 'Broken Seals in the Mountain Library',
        atmosphere:
          'Crisp mountain wind sweeps past the ceremonial torii as Master Takeshi rests his wooden staff.',
        narrative:
          'In a fictional mountain archive, clerks issued official charters to travelers across the realm. Yet trouble grew: PDF generation produced unreadable scrolls, requests stalled while waiting for heavy files, and sudden failures left half-written records behind. Watching the library falter, one disciplined builder—Vipul—climbed the stone steps to steady the craft.',
        hanaWhisper: 'Strength without balance fractures the moment heavy weight arrives.',
      },
      {
        id: 'takeshi-ch-2',
        chapterLabel: 'Chapter II',
        title: 'Inspecting the Heavy Stance',
        atmosphere: 'Takeshi taps his staff against a balance post, steady as bedrock.',
        narrative:
          'Vipul worked alongside the archive scribes to trace how each scroll was forged in Java and Spring Boot. He spotted three flaws: missing input validation let malformed data reach templates, file storage wrote directly mid-request, and synchronous PDF generation blocked callers until timeouts struck—leaving broken metadata whenever a step failed.',
        hanaWhisper: 'Before correcting a strike, see where your footing slips.',
      },
      {
        id: 'takeshi-ch-3',
        chapterLabel: 'Chapter III',
        title: 'Validation and Background Discipline',
        atmosphere: 'Thin clouds drift across the high dojo ridge under golden afternoon sun.',
        narrative:
          'Using sound engineering judgement, Vipul separated swift reception from heavy labor. Incoming requests first passed strict validation before entering a queue. Background jobs then handled PDF generation asynchronously in Java and Spring Boot, keeping the user-facing API light while scribes could track each scroll’s progress cleanly.',
        hanaWhisper: 'A calm warrior does not carry tomorrow’s burden in today’s breath.',
      },
      {
        id: 'takeshi-ch-4',
        chapterLabel: 'Chapter IV',
        title: 'Safe Storage and Retry Handling',
        atmosphere: 'A stone lantern flickers beside the mountain shrine’s cedar eaves.',
        narrative:
          'Next, Vipul hardened failure recovery. Completed documents were written atomically to reliable file storage only after full verification, never leaving half-built scrolls exposed. When transient glitches interrupted external templates or storage, smart retry handling with clear backoff re-ran the task cleanly—preserving consistent state if a job still needed manual review.',
        hanaWhisper: 'Fall seven times, rise cleanly on the eighth—without leaving debris behind.',
      },
      {
        id: 'takeshi-ch-5',
        chapterLabel: 'Chapter V',
        title: 'Tested Against the Mountain Gale',
        atmosphere: 'Twilight stars appear above the torii gates as the mountain grows still.',
        narrative:
          'With the library team, Vipul tested bursts of malformed inputs, slow storage, and mid-flight failures. Bad requests were caught early, retries recovered gracefully, and every stored PDF arrived intact. Mastery in engineering, like martial discipline, lies in calm preparation—so even under storming skies, every scroll rings true.',
        hanaWhisper: 'May your craft stand firm, no matter how steep the mountain climb.',
      },
    ],
    techSummary: {
      heading: 'Proposed Architecture Summary (Fictional Scenario)',
      note: 'Technologies and patterns featured as proposed solutions in this story:',
      items: [
        { name: 'Java & Spring Boot', role: 'Resilient APIs & asynchronous processing core' },
        { name: 'Validation', role: 'Early rejection of malformed payloads & inputs' },
        { name: 'Background Jobs', role: 'Non-blocking queues for heavy document tasks' },
        { name: 'PDF Generation & Storage', role: 'Verified document assembly & atomic file writes' },
        { name: 'Retry Handling', role: 'Safe backoff recovery without partial records' },
      ],
    },
  },
}
