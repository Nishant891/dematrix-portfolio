export const profile = {
  name: "Nishant Sharma",
  photo: "/images/nishant-sharma.webp",
  role: "Site Reliability Engineer",
  location: "Bangalore, India",
  email: "nishant19072003@gmail.com",
};

export const socials = [
  { name: "GitHub", href: "https://github.com/Nishant891" },
  { name: "Medium", href: "https://medium.com/@dematrix40" },
  { name: "YouTube", href: "https://www.youtube.com/@dematrixv0" },
] as const;

export const selectedArticleSlugs = [
  "firecracker-microvm-installation-and-boot-up",
  "how-i-created-an-order-matching-engine",
  "the-best-explanation-of-aws",
  "the-mathematicians-tool-to-detect-fraud",
];

export const projects = [
  {
    name: "SEC Filing Analyzer",
    href: "https://www.producthunt.com/products/sec-filing-analyzer",
    description: "SEC fillings 10K, 8K analysis, implemented using RAG",
  },
  {
    name: "jwt-authx",
    href: "https://www.npmjs.com/package/jwt-authx",
    description: "Minimal, usable authentication template · 1,000+ npm downloads",
  },
  {
    name: "WebAssembly games",
    href: "https://nishant891.github.io/web-assembly-games/",
    description: "Check it out, it’s fun.",
  },
];

export const connections = [
  { name: "LinkedIn", href: "https://www.linkedin.com/in/nishant-sharma-771653245/" },
  { name: "X", href: "https://x.com/Nishant48945102" },
  { name: "Email", href: "mailto:" + profile.email },
];
