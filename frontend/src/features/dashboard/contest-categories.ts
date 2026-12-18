import type { DashboardEvent } from "./api";

export type ContestCategory = "hackathon" | "ctf" | "datathon" | "competitive-programming" | "other";

export const categoryLabels: Record<ContestCategory | "all", string> = {
  all: "All categories",
  hackathon: "Hackathon",
  ctf: "CTF",
  datathon: "Datathon",
  "competitive-programming": "Competitive Programming",
  other: "Other",
};

const titleCategories: ReadonlyArray<{ category: ContestCategory; pattern: RegExp }> = [
  { category: "ctf", pattern: /\b(?:ctfs?|capture[\s-]+the[\s-]+flag)\b/i },
  { category: "datathon", pattern: /\b(?:data[\s-]*thons?|data[\s-]+science[\s-]+(?:challenge|competition|contest))\b/i },
  { category: "hackathon", pattern: /\b(?:hackathons?|hack[\s-]+a[\s-]+thons?)\b/i },
];

const organizerCategories: ReadonlyArray<{
  category: ContestCategory;
  names: readonly string[];
  hosts: readonly string[];
}> = [
  {
    category: "ctf",
    names: ["ctftime", "hack the box", "picoctf", "tryhackme"],
    hosts: ["ctftime.org", "hackthebox.com", "picoctf.org", "tryhackme.com"],
  },
  {
    category: "datathon",
    names: ["aicrowd", "drivendata", "kaggle", "zindi"],
    hosts: ["aicrowd.com", "drivendata.org", "kaggle.com", "zindi.africa"],
  },
  {
    category: "hackathon",
    names: ["devfolio", "devpost", "dorahacks", "major league hacking", "mlh"],
    hosts: ["devfolio.co", "devpost.com", "dorahacks.io", "mlh.io"],
  },
  {
    category: "competitive-programming",
    names: ["atcoder", "codechef", "codeforces", "codingame", "hackerearth", "hackerrank", "icpc", "kattis", "leetcode", "topcoder", "usaco"],
    hosts: [
      "ac.nowcoder.com", "acm.timus.ru", "atcoder.jp", "codechef.com", "codeforces.com",
      "codingame.com", "codingcompetitions.withgoogle.com", "hackerearth.com", "hackerrank.com",
      "icpc.global", "ioinformatics.org", "kattis.com", "leetcode.com", "luogu.com.cn",
      "teamscode.org", "topcoder.com", "ucup.ac", "usaco.org", "uva.onlinejudge.org",
    ],
  },
];

const programmingResources = new Set(["facebook.com/hackercup", "naukri.com/code360"]);
const programmingTitle = /\b(?:competitive[\s-]+programming|programming[\s-]+(?:contest|competition)|icpc)\b/i;

function organizerCategory(value: string): ContestCategory | undefined {
  const source = value.trim().toLowerCase();
  const byName = organizerCategories.find(({ names }) => names.includes(source));
  if (byName) return byName.category;

  let url: URL;
  try {
    url = new URL(source.includes("://") ? source : `https://${source}`);
  } catch {
    return undefined;
  }
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) return undefined;

  const host = url.hostname.replace(/^www\./, "").replace(/\.$/, "");
  const firstPathSegment = url.pathname.split("/")[1];
  if (programmingResources.has(`${host}/${firstPathSegment}`)) return "competitive-programming";

  return organizerCategories.find(({ hosts }) =>
    hosts.some((domain) => host === domain || host.endsWith(`.${domain}`)),
  )?.category;
}

export function getContestCategory(event: Pick<DashboardEvent, "title" | "platform" | "url">): ContestCategory {
  const titleCategory = titleCategories.find(({ pattern }) => pattern.test(event.title));
  return titleCategory?.category
    ?? organizerCategory(event.platform)
    ?? organizerCategory(event.url)
    ?? (programmingTitle.test(event.title) ? "competitive-programming" : "other");
}
