/**
 * Everything Hush says that isn't a tip. Nothing is random: each key has a
 * fixed line (or a short list that's walked through in order if the same
 * thing happens again), with separate wording for gaming mode.
 */

export type Line = string | string[]
export type ModeLines = { normal?: Line; game?: Line }

/** First time each section reaches the middle of the screen, per visit. */
export const SECTION_LINES: Record<string, ModeLines> = {
  achievements: {
    normal: "trophy room. he grinded for every single one of these.",
    game: "career stats. check the K/D on this guy.",
  },
  experience: {
    normal: "work history. aka the main quest.",
    game: "campaign mode. no skipping cutscenes.",
  },
  projects: {
    normal: "his builds. some of these have actual users. wild.",
    game: "loadout. everything here shipped to prod.",
  },
  skills: {
    normal: "skill tree. he's still putting points in.",
    game: "abilities. nothing's on cooldown.",
  },
  games: {
    game: "the library. judge his taste, i dare you.",
  },
  footer: {
    normal: "end of the map. you made it.",
    game: "final round. comms are open.",
  },
}

/** Clicks, opens and hovers, keyed by what was touched. */
export const LINES: Record<string, ModeLines> = {
  // ---- experience (opening a card) -------------------------------------
  "exp:1": {
    normal: ["Optum. healthcare at UnitedHealth scale. no pressure.", "SDE intern, summer 2026. the first pro team signing."],
    game: ["Optum: his first pro team signing. huge.", "UnitedHealth scale. that's ranked, not unrated."],
  },
  "exp:2": {
    normal: ["open-source bitcoin wallet code. he touched real money stuff.", "ZeusLN. merged PRs > likes."],
    game: ["Summer of Bitcoin. sats acquired. probably.", "open source side quest: completed."],
  },
  "exp:3": {
    normal: ["he explains contest problems to people. for fun. voluntarily.", "PCD head. the guy who knows why your solution TLE'd."],
    game: ["PCD Head: explains exactly how you got hard stuck.", "coach mode. vod reviews, but for code."],
  },

  // ---- projects (scrolling to one, or picking it) -----------------------
  "project:1": {
    normal: "200 people, same seat, 0 double bookings. take that, ticket sites.",
    game: "0 double bookings under load. clean ace.",
  },
  "project:2": {
    normal: "3,000+ students use this. 4.9 stars. i'd give it 5.",
    game: "4.9 rating. that's radiant-tier for an app.",
  },
  "project:3": {
    normal: "A* finds the exit before the fire does. hopefully.",
    game: "pathfinding better than your teammates' rotations.",
  },
  "project:4": {
    normal: "an AI that watches your face during interviews. character building.",
    game: "practice range, but for interviews.",
  },
  "project:5": {
    normal: "edit the windows registry by just asking. what could go wrong.",
    game: "console commands for windows. no cheats though.",
  },
  "project:6": {
    normal: "find teammates by skill. unlike solo queue.",
    game: "LFG, but for hackathons.",
  },
  "project:7": {
    normal: "a bank with MFA and OTPs. more secure than my save files.",
    game: "vault secured. nobody's planting here.",
  },
  "view:terminal": { normal: "terminal view? ok hacker.", game: "dev console unlocked." },
  "view:showcase": { normal: "back to the pretty view.", game: "back to the menu screen." },

  // ---- achievements (hover) ---------------------------------------------
  "ach:1": { normal: "Candidate Master. he's touched purple. respect.", game: "CM on Codeforces. that's immortal rank." },
  "ach:2": { normal: "186th in the WORLD. not a typo.", game: "#186 globally. top of the leaderboard energy." },
  "ach:3": { normal: "4 stars on CodeChef. he collects stars like i collect pokes.", game: "4 star. one more and it's a full lobby." },
  "ach:4": { normal: "Google's code challenge, round 2. casual.", game: "round 2 vs Google's bracket. not bad." },
  "ach:5": { normal: "Summer of Bitcoin. selected. paid in vibes and sats.", game: "drafted for Summer of Bitcoin." },
  "ach:6": { normal: "6th out of 6,000+. top 0.1%. casually.", game: "6th of 6,000. that's a podium-adjacent clutch." },
  "ach:7": { normal: "Flipkart Grid semifinalist. so close to the finals.", game: "semis. next season, finals." },
  "ach:8": { normal: "Amazon ML Summer School. the robots chose him.", game: "Amazon ML bootcamp: passed tryouts." },
  "ach:9": { normal: "1st place. gold medal energy.", game: "1st place. team ace." },
  "ach:10": { normal: "32nd at QuantFest. quant bros fear him.", game: "#32 in a quant lobby. sweaty." },
  "ach:11": { normal: "top 0.76% of 1.1M people. the OG grind.", game: "JEE: the hardest ranked season of all." },

  // ---- skills (opening one) ---------------------------------------------
  "skill:C++": { normal: "C++. the language of people who rank on Codeforces.", game: "C++. the sniper rifle of languages." },
  "skill:Python": { normal: "Python. the duct tape of AI.", game: "Python. versatile. like a Sheriff." },
  "skill:Java": { normal: "Java. verbose, reliable, a little dramatic.", game: "Java. tanky. takes forever to set up." },
  "skill:JavaScript": { normal: "JavaScript. '1' + 1 = '11'. we don't talk about it.", game: "JavaScript. chaotic. unranked energy." },
  "skill:TypeScript": { normal: "TypeScript. because `any` is a crime.", game: "TypeScript. JavaScript with a crosshair." },
  "skill:Go": { normal: "Go. fast. like me when you poke.", game: "Go. low ping language." },
  "skill:React": { normal: "React. i'm literally made of it.", game: "React. my whole body runs on it." },
  "skill:Next.js": { normal: "Next.js. you're inside it right now.", game: "Next.js. this map was built with it." },
  "skill:Tailwind CSS": { normal: "Tailwind. class names longer than this sentence.", game: "Tailwind. skins for the whole UI." },
  "skill:Spring Boot": { normal: "Spring Boot. java, but make it enterprise.", game: "Spring Boot. the heavy armour." },
  "skill:Node.js": { normal: "Node. the backend that never sleeps. like him.", game: "Node. always queued up." },
  "skill:PostgreSQL": { normal: "Postgres. where FirstRow keeps its seats honest.", game: "Postgres. no double bookings on its watch." },
  "skill:*": {
    normal: ["{name}. certified. probably.", "{name}? he's dangerous with that.", "{name}. another point in the skill tree."],
    game: ["{name}. equipped.", "{name}. in the loadout.", "{name}. maxed out. probably."],
  },
  "cat:All": { normal: "everything. show-off.", game: "full arsenal." },
  "cat:Languages": { normal: "polyglot behaviour.", game: "weapon classes." },
  "cat:Frontend": { normal: "the pretty pixels.", game: "cosmetics." },
  "cat:Backend": { normal: "where the bugs hide.", game: "the engine room." },
  "cat:*": { normal: "filtering. smart.", game: "sorting the inventory." },

  // ---- hero buttons -----------------------------------------------------
  "hover:hire": { normal: "yes. click that. hire him.", game: "this one. click it. instant lock." },
  hire: { normal: "inbox incoming. he's gonna be so happy.", game: "recruit request sent. W." },
  call: { normal: "calling him? bold. respect.", game: "voice comms? brave." },
  cv: { normal: "downloading the CV. good choice.", game: "pulling his match history." },
  github: { normal: "his github. the commit graph is green, i checked.", game: "checking his replays." },

  // ---- game library (hover) ---------------------------------------------
  "game:Valorant": { game: "his main. also his villain origin story." },
  "game:Hogwarts Legacy": { game: "he's been 'just finishing one quest' for weeks." },
  "game:Red Dead Redemption 2": { game: "he cried. don't tell him i told you." },
  "game:Cyberpunk 2077": { game: "wake up samurai. he did. eventually." },
  "game:Spider-Man 2": { game: "swung around so much he forgot the story." },
  "game:Grand Theft Auto V": { game: "missions done: few. cars stolen: many." },
  "game:Call of Duty: Modern Warfare": { game: "one more round. said 400 times." },
  "game:Call of Duty: Black Ops": { game: "the numbers, mason. what do they mean." },
  "game:Grand Theft Auto VI": { game: "he's waiting. we're all waiting." },
  "game:*": { game: ["good pick. respect.", "solid choice. he has taste. sometimes."] },
  outdoors: { normal: "touching grass. literally.", game: "IRL side quest. no respawns up there." },

  // ---- links by where they go -------------------------------------------
  "link:github": { normal: "stalking his github? he'll act surprised.", game: "scouting his github. smart." },
  "link:linkedin": { normal: "linkedin? keep it professional, you two.", game: "linkedin. the ranked ladder of jobs." },
  "link:instagram": { normal: "insta. mostly mountains, trust.", game: "insta. it's all mountain pics, i swear." },
  "link:mail": { normal: "an email? old school. i like it.", game: "DMs open." },
  "link:drive": { normal: "checking receipts? fair.", game: "asking for proof? fair. it's legit." },
  "link:codeforces": { normal: "his codeforces. pure pain, in graph form.", game: "his rank history. sweaty." },
  "link:store": { normal: "download it. 4.9 stars don't lie.", game: "install it. GG." },
  "link:*": { normal: "leaving? come back after.", game: "alt-tabbing? come back." },

  // ---- colour palette ---------------------------------------------------
  "palette:crimson": { normal: "red. faster. obviously." },
  "palette:emerald": { normal: "green. toxic. like ranked lobbies." },
  "palette:amber": { normal: "gold. main character energy." },
  "palette:royal": { normal: "blue. calm. suspicious." },
  "palette:cyber": { normal: "back to default. classic." },

  // ---- just being around ------------------------------------------------
  "ambient:hover-hush": { normal: "don't even think about it.", game: "don't. i will dodge." },
  "ambient:fast-scroll": { normal: "speedrunning the portfolio?", game: "any% speedrun detected." },
  "ambient:bottom": { normal: "you scrolled the whole thing. GG.", game: "full map cleared. GG." },
  "ambient:top": { normal: "back to spawn.", game: "back to spawn. rotate." },
  "ambient:return": { normal: "you left. i stayed. loyal, unlike your teammates.", game: "you alt-tabbed. i held the site." },
  "ambient:copy": { normal: "copying stuff? at least credit him.", game: "copy-pasting? that's how you get banned." },
  "ambient:right-click": { normal: "right click? inspecting? nerd. i love it.", game: "checking the source? wallhacks are bannable." },
  "ambient:rage-click": { normal: "rage clicking won't fix it.", game: "spamming won't fix your aim." },
  "ambient:leave-window": { normal: "where you going?", game: "don't leave mid-match." },
  "ambient:resize": { normal: "stop squishing the site. that's my job.", game: "changing res mid-game? bold." },
  "ambient:theme-spam": { normal: "make up your mind.", game: "" },
  "ambient:kill-feed": { game: ["nice. +1 for him.", "another one.", "he's on a streak. don't jinx it."] },
}

// Section lines live in the same lookup, as "section:<id>".
for (const [id, lines] of Object.entries(SECTION_LINES)) LINES[`section:${id}`] = lines

/** First thing Hush says, depending on the visitor's local time. */
export function greeting(hour: number, game: boolean) {
  if (hour >= 5 && hour < 12)
    return game ? "morning lobby. warm up first." : "morning. coffee first, then recruiting."
  if (hour >= 12 && hour < 17)
    return game ? "afternoon queue. let's go." : "afternoon. perfect time to hire someone."
  if (hour >= 17 && hour < 22)
    return game ? "evening. prime time for ranked." : "evening. one more match, then this portfolio."
  return game ? "it's late. one more game. then sleep. (you won't.)" : "it's late. go to sleep. or queue one more."
}

/** The script entry a key uses: its own, or its group's catch-all ("skill:*"). */
export function resolveKey(key: string): string | null {
  if (LINES[key]) return key
  const i = key.indexOf(":")
  if (i > 0 && LINES[`${key.slice(0, i)}:*`]) return `${key.slice(0, i)}:*`
  return null
}

/**
 * The line for a script entry in the current mode. `count` is how many times
 * this entry has spoken already: lists are walked in order and then it goes
 * quiet; catch-alls loop, because they cover many different things.
 */
export function lineFor(entryKey: string, game: boolean, count: number, name?: string): string | null {
  const entry = LINES[entryKey]
  if (!entry) return null
  const l = (game ? entry.game ?? entry.normal : entry.normal) as Line | undefined
  if (!l) return null
  const list = Array.isArray(l) ? l : [l]
  const wild = entryKey.endsWith(":*")
  const text = wild ? list[count % list.length] : list[count]
  if (!text) return null
  return name ? text.replace("{name}", name) : text
}

/** Which link line fits a URL. */
export function linkKey(href: string) {
  if (href.startsWith("mailto:")) return "link:mail"
  if (href.startsWith("tel:")) return "call"
  try {
    const host = new URL(href, location.href).hostname
    if (host === location.hostname) return null
    if (host.includes("github")) return "link:github"
    if (host.includes("linkedin")) return "link:linkedin"
    if (host.includes("instagram")) return "link:instagram"
    if (host.includes("drive.google") || host.includes("docs.google")) return "link:drive"
    if (host.includes("codeforces") || host.includes("codechef")) return "link:codeforces"
    if (host.includes("play.google") || host.includes("apps.apple")) return "link:store"
    return "link:*"
  } catch {
    return null
  }
}
