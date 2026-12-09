/* Gaming mode content: what I play, and what I do when I'm away from screens entirely. */

export type GameStatus = "playing" | "played" | "wishlist"

export type GameType = {
  title: string
  /** Smaller line under the title, e.g. which entries of a series. */
  subtitle?: string
  /** Portrait cover art in /public/games (600x900). */
  image: string
  genre: string
  status: GameStatus
  /** A one-line personal take. */
  note: string
  /** Two colours for the glow behind the card. */
  colors: [string, string]
}

/** The favourite, and the most hated. Same game. */
export const valorant = {
  tagline: "My favourite game. Also the one I hate most.",
  relationship: "It's complicated",
  stats: [
    { label: "PLAYS", value: "Almost daily" },
    { label: "UNLESS", value: "There's work to ship" },
    { label: "FAVOURITE?", value: "Yes" },
    { label: "MOST HATED?", value: "Also yes" },
    { label: "QUITTING?", value: "Every night" },
    { label: "BACK TOMORROW?", value: "Obviously" },
  ],
}

export const games: GameType[] = [
  {
    title: "Hogwarts Legacy",
    image: "/games/hogwarts.webp",
    genre: "Open-world RPG",
    status: "playing",
    note: "Sorted into a house, still getting lost on the moving staircases.",
    colors: ["#1e3a5f", "#c9a227"],
  },
  {
    title: "Red Dead Redemption 2",
    image: "/games/rdr2.webp",
    genre: "Open-world western",
    status: "played",
    note: "Cried at the ending. Not ashamed.",
    colors: ["#7a1c12", "#d9a05b"],
  },
  {
    title: "Cyberpunk 2077",
    image: "/games/cyberpunk.webp",
    genre: "Open-world RPG",
    status: "played",
    note: "Came for Night City, stayed for Johnny Silverhand's attitude.",
    colors: ["#0b3d3a", "#f3e600"],
  },
  {
    title: "Spider-Man 2",
    image: "/games/spiderman2.webp",
    genre: "Action-adventure",
    status: "played",
    note: "Web-swinging across New York never gets old.",
    colors: ["#7f0d1a", "#1b1b3a"],
  },
  {
    title: "Grand Theft Auto V",
    image: "/games/gta5.webp",
    genre: "Open-world action",
    status: "played",
    note: "More hours causing chaos in Los Santos than doing missions.",
    colors: ["#1f5f2a", "#e8b83c"],
  },
  {
    title: "Call of Duty: Modern Warfare",
    image: "/games/modern-warfare.webp",
    subtitle: "MW II · MW III · MW 4",
    genre: "FPS",
    status: "played",
    note: "Campaign first. Then one round of multiplayer. Then another.",
    colors: ["#3b4a2a", "#9aa37a"],
  },
  {
    title: "Call of Duty: Black Ops",
    image: "/games/black-ops.webp",
    genre: "FPS",
    status: "played",
    note: "The twists I never saw coming.",
    colors: ["#2a2a2a", "#e07b22"],
  },
  {
    title: "Grand Theft Auto VI",
    image: "/games/gta6.webp",
    genre: "Open-world action",
    status: "wishlist",
    note: "Finally out. Just not for me yet. Waiting, patiently-ish.",
    colors: ["#ff5f9e", "#ffb347"],
  },
]

/** Off-screen: the open world that doesn't need a GPU. */
export const outdoors = {
  title: "Open world, real life",
  tagline: "Mountains, snow, long treks and views worth the climb.",
  objectives: [
    { text: "Trek somewhere the road gives up", done: true },
    { text: "Stand in fresh snow", done: true },
    { text: "Watch the sun rise over a ridge", done: true },
    { text: "Find a view better than any game's graphics", done: true },
    { text: "Next summit", done: false },
  ],
  stats: [
    { label: "BIOME", value: "Mountains & snow" },
    { label: "GRAPHICS", value: "Real life, max settings" },
    { label: "FAST TRAVEL", value: "Disabled. You walk." },
    { label: "SAVE POINT", value: "Any summit" },
  ],
}
