export type Shot = { src: string; name: string; alt: string };
export type Project = {
  slug: string;
  lines: [string, string];
  name: string;
  line: string;
  state: "Live" | "Launching soon" | "Building now";
  live?: string;
  pages?: [string, string, number][];
  quiet?: boolean;
  phone?: boolean;
  tint: string;
  art: string[];
  hat: number;
  shots: Shot[];
  facts: [string, string][];
  tools: string;
  say: string[];
};

export const PROJECTS: Project[] = [
  {
    slug: "gasthaus-zur-boerse",
    lines: ["GASTHAUS", "ZUR BÖRSE"],
    name: "Gasthaus zur Börse",
    line: "A German restaurant and guesthouse. Scroll, and its window opens.",
    state: "Live",
    live: "https://www.gasthauszurboerse.de",
    quiet: true,
    pages: [
      ["Home", "/", 0],
      ["Menu", "/speisekarte", 1],
      ["Contact", "/kontakt", 4],
    ],
    phone: true,
    tint: "#7c1f27",
    art: ["#.#.#.###", "#.#.#.###", "#.#.#.###", "#####.###", ".###..###", "..#....#.", "..#....#.", "..#....#.", "..#....#."],
    hat: 4,
    shots: [
      { src: "/projects/gasthaus-home", name: "Home", alt: "Gasthaus zur Börse home page, a yellow house wall with a white window looking into the dining room" },
      { src: "/projects/gasthaus-menu", name: "Menu", alt: "Gasthaus zur Börse menu with numbered dishes and prices" },
      { src: "/projects/gasthaus-seasons", name: "Seasons", alt: "Calendar that shows which dishes are in season each month" },
      { src: "/projects/gasthaus-rooms", name: "Rooms", alt: "Guest rooms with a photo of a double room" },
      { src: "/projects/gasthaus-contact", name: "Contact", alt: "Contact page with a form to ask for a table, a room or a party" },
    ],
    facts: [
      ["67", "numbered dishes on one page"],
      ["5", "guest rooms to ask for"],
      ["1", "form for tables, rooms and parties"],
    ],
    tools: "Next.js, React and Tailwind CSS",
    say: ["Guten Appetit!", "I’m the chef now."],
  },
  {
    slug: "khakigemstone",
    lines: ["KHAKI", "GEMSTONE"],
    name: "KhakiGemstone",
    line: "An online gem shop, with private areas for investors and agents.",
    state: "Live",
    live: "https://khaki-gemstone-37sf.vercel.app",
    pages: [
      ["Home", "/", 0],
      ["Shop", "/shop", 1],
      ["About", "/aboutUs", 3],
    ],
    phone: true,
    tint: "#b80672",
    art: ["..#####..", ".#.#.#.#.", "#..#.#..#", "#########", ".#.#.#.#.", ".#.#.#.#.", "..#.#.#..", "...###...", "....#...."],
    hat: 1,
    shots: [
      { src: "/projects/khaki-home", name: "Home", alt: "KhakiGemstone home page with a pink gemstone between two fingers" },
      { src: "/projects/khaki-shop", name: "Shop", alt: "KhakiGemstone shop with filters and gemstone prices" },
      { src: "/projects/khaki-product", name: "One stone", alt: "KhakiGemstone product page for a blue zircon" },
      { src: "/projects/khaki-about", name: "About", alt: "KhakiGemstone about page" },
    ],
    facts: [
      ["5", "portals in one system"],
      ["40+", "pages"],
      ["5", "kinds of login"],
    ],
    tools: "React, Node, Express and MongoDB",
    say: ["Ooh, shiny!", "Do I look rich?"],
  },
  {
    slug: "zamzam-paints",
    lines: ["ZAMZAM", "PAINTS"],
    name: "Zamzam Paints",
    line: "Runs a whole paint shop: sales, stock, unpaid bills and reports.",
    state: "Launching soon",
    phone: true,
    tint: "#1668d8",
    art: ["#######..", "#######.#", "#######.#", "........#", "...######", "...#.....", "...#.....", "..###....", "..###...."],
    hat: 2,
    shots: [
      { src: "/projects/zamzam-dashboard", name: "Dashboard", alt: "Zamzam Paints dashboard with sales, expenses and low stock" },
      { src: "/projects/zamzam-sale", name: "New sale", alt: "Zamzam Paints new sale with four paints in the cart" },
      { src: "/projects/zamzam-shades", name: "Shades", alt: "Zamzam Paints shades library with colour codes" },
      { src: "/projects/zamzam-reports", name: "Reports", alt: "Zamzam Paints reports with a chart of paint colours sold" },
    ],
    facts: [
      ["18", "screens"],
      ["2", "places to track stock"],
      ["1", "assistant that speaks Urdu"],
    ],
    tools: "Next.js, TypeScript, MySQL and Gemini",
    say: ["I smell fresh paint.", "How’s the hat?"],
  },
];

export const inkOn = (tint: string) => (tint === "#feaf3a" ? "#0c0b0a" : "#ffffff");
