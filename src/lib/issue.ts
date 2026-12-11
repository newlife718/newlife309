import { readdir, readFile } from "node:fs/promises";

const newlifeDirectory = new URL("../../public/newlife/", import.meta.url);
const sharedContactFile = new URL("../../contact.md", import.meta.url);
const reservedMarkdownFiles = new Set([
  "bibleVerses.md",
  "contact.md",
  "files_list.md",
  "issueinfo.md",
]);

export interface IssueArticle {
  id: string;
  path: string;
  title: string;
  author?: string;
  body: string;
}

export interface IssueDetails {
  title: string;
  subtitle: string;
  bibleVerse: string;
  routeId: string;
  hasContact: boolean;
}

function getMarkdownDirectory(sourceId: string) {
  if (!/^\d+$/.test(sourceId)) {
    throw new Error(`Invalid issue directory name: ${sourceId}`);
  }

  return new URL(`${sourceId}/markdown/`, newlifeDirectory);
}

function getRouteId(title: string, fallback: string) {
  const issueNumber = title.match(/第([0-9〇零一二兩两三四五六七八九]+)期/)?.[1];
  if (!issueNumber) {
    return fallback;
  }

  const digits: Record<string, string> = {
    〇: "0",
    零: "0",
    一: "1",
    二: "2",
    兩: "2",
    两: "2",
    三: "3",
    四: "4",
    五: "5",
    六: "6",
    七: "7",
    八: "8",
    九: "9",
  };

  return [...issueNumber].map((digit) => digits[digit] ?? digit).join("");
}

function updateAssetPaths(markdown: string, sourceId: string) {
  return markdown.replace(/\/newlife\/\d+\//g, `/newlife/${sourceId}/`);
}

export async function getIssueIds() {
  const entries = await readdir(newlifeDirectory, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
}

export async function getIssueIdsWithContact() {
  const issueIds = await getIssueIds();
  const sharedContact = await readFile(sharedContactFile, "utf8");
  if (sharedContact.trim()) {
    return issueIds;
  }

  const issuesWithContact = await Promise.all(
    issueIds.map(async (sourceId) => {
      const files = await readdir(getMarkdownDirectory(sourceId), {
        withFileTypes: true,
      });
      return files.some(
        (file) => file.isFile() && file.name === "contact.md"
      )
        ? sourceId
        : undefined;
    })
  );

  return issuesWithContact.filter((sourceId): sourceId is string =>
    Boolean(sourceId)
  );
}

export async function getIssueDetails(sourceId: string): Promise<IssueDetails> {
  const markdownDirectory = getMarkdownDirectory(sourceId);
  const [issueInfo, bibleVerse, files, sharedContact] = await Promise.all([
    readFile(new URL("issueinfo.md", markdownDirectory), "utf8"),
    readFile(new URL("bibleVerses.md", markdownDirectory), "utf8"),
    readdir(markdownDirectory, { withFileTypes: true }),
    readFile(sharedContactFile, "utf8"),
  ]);
  const headings = [...issueInfo.matchAll(/^#{1,2}\s+(.+)$/gm)].map(
    ([, heading]) => heading.trim()
  );

  return {
    title: headings[0] ?? `新生命 第${sourceId}期`,
    subtitle: headings[1] ?? "新生命季刊",
    bibleVerse: updateAssetPaths(bibleVerse, sourceId),
    routeId: getRouteId(headings[0] ?? "", sourceId),
    hasContact:
      Boolean(sharedContact.trim()) ||
      files.some((file) => file.isFile() && file.name === "contact.md"),
  };
}

export async function getIssueContact(sourceId: string) {
  const markdownDirectory = getMarkdownDirectory(sourceId);
  const files = await readdir(markdownDirectory, { withFileTypes: true });
  const hasIssueContact = files.some(
    (file) => file.isFile() && file.name === "contact.md"
  );
  return readFile(
    hasIssueContact
      ? new URL("contact.md", markdownDirectory)
      : sharedContactFile,
    "utf8"
  );
}

export async function getIssueArticles(
  sourceId: string
): Promise<IssueArticle[]> {
  const markdownDirectory = getMarkdownDirectory(sourceId);
  const filesList = await readFile(
    new URL("files_list.md", markdownDirectory),
    "utf8"
  );
  const filenames = filesList
    .split(/\r?\n/)
    .map((filename) => filename.trim())
    .filter(Boolean);
  const listedFilenames = new Set<string>();

  for (const filename of filenames) {
    if (
      !filename.endsWith(".md") ||
      filename.includes("/") ||
      filename.includes("\\") ||
      reservedMarkdownFiles.has(filename)
    ) {
      throw new Error(
        `Invalid article filename in ${sourceId}/markdown/files_list.md: ${filename}`
      );
    }

    if (listedFilenames.has(filename)) {
      throw new Error(
        `Duplicate article filename in ${sourceId}/markdown/files_list.md: ${filename}`
      );
    }
    listedFilenames.add(filename);
  }

  return Promise.all(
    filenames.map(async (filename, index) => {
      const source = await readFile(new URL(filename, markdownDirectory), "utf8");
      const title = source.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? filename;
      const author = source.match(/^##\s+(.+)$/m)?.[1]?.trim();
      const body = source
        .replace(/^#\s+.+\r?\n+/, "")
        .replace(/^##\s+.+\r?\n+/, "");

      return {
        id: String(index + 1).padStart(2, "0"),
        path: filename.replace(/\.md$/, ""),
        title,
        author,
        body: updateAssetPaths(body, sourceId),
      };
    })
  );
}
