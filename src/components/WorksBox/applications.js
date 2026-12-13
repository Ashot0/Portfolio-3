import astralBastion from "@/assets/Projects/astral-bastion.png";
import deadZoneSurvivors from "@/assets/Projects/dead-zone-survivors.png";

// Add img, live or code when public materials are available.
// platform: web | mobile | desktop | games | ai. Remove an object to remove its card.
const applications = [
  {
    name: "Astral Bastion",
    platform: "games",
    img: astralBastion,
    description:
      "A portrait 2D survivors-like game: defend an astral core, collect energy, combine weapons and upgrades, and survive escalating enemy waves.",
    tags: ["Godot", "GDScript", "2D", "Android"],
  },
  {
    name: "Dead Zone: Survivors",
    platform: "games",
    img: deadZoneSurvivors,
    description:
      "A zombie survivors-like game with ten-minute runs, character progression, weapon combinations and boss encounters. Built for keyboard and touch controls.",
    tags: ["Godot", "GDScript", "2D", "Android"],
  },
  {
    name: "Світло · Android",
    platform: "mobile",
    description:
      "Power outage schedules for the Odesa region, with saved addresses, a weekly overview, Android widgets and local notifications.",
    tags: ["React Native", "Expo", "TypeScript", "Android"],
  },
  {
    name: "Світло · Windows",
    platform: "desktop",
    description:
      "A desktop companion for DTEK outage schedules, with address search and a saved household selection.",
    tags: ["Electron", "JavaScript", "Windows"],
  },
  {
    name: "RemoveWorkPC",
    platform: "desktop",
    description:
      "Native Windows remote desktop software: a Rust client and server, encrypted connections and screen streaming.",
    tags: ["Rust", "Win32", "TLS", "Tokio"],
  },
  {
    name: "Ash.ink Scheduler",
    platform: "web",
    description:
      "Scheduled publishing to Pinterest and Telegram, with a MongoDB message queue, API integrations and retry handling.",
    tags: ["Node.js", "Express", "MongoDB", "Telegraf"],
  },
  {
    name: "Telegram Media Scheduler",
    platform: "web",
    description:
      "A Telegram media scheduling bot with support for multiple attachment types and a monitoring server.",
    tags: ["Node.js", "Telegraf", "Express", "lowdb"],
  },
  {
    name: "CryptoPunk",
    platform: "web",
    description:
      "A trading bot prototype with a separate backend core and web interface. WebSocket market data streaming and a Vue monitoring dashboard.",
    tags: ["Vue", "Node.js", "Express", "WebSocket"],
  },
];

export default applications;
