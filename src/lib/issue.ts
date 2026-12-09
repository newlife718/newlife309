import { readFile } from "node:fs/promises";

const markdownDirectory = new URL(
  "../../public/newlife/332/markdown/",
  import.meta.url
);

export interface IssueArticle {
  id: string;
  path: string;
  title: string;
  author?: string;
  body: string;
}

export async function getIssueDetails() {
  const [issueInfo, bibleVerse] = await Promise.all([
    readFile(new URL("issueinfo.md", markdownDirectory), "utf8"),
    readFile(new URL("bibleVerses.md", markdownDirectory), "utf8"),
  ]);
  const headings = [...issueInfo.matchAll(/^#{1,2}\s+(.+)$/gm)].map(
    ([, heading]) => heading.trim()
  );

  return {
    title: headings[0] ?? "新生命 第三三二期",
    subtitle: headings[1] ?? "二零二五 春季刊",
    bibleVerse,
  };
}

export async function getIssueArticles(): Promise<IssueArticle[]> {
  const fileList = await readFile(
    new URL("files_list.md", markdownDirectory),
    "utf8"
  );
  const filenames = fileList
    .split(/\r?\n/)
    .map((filename) => filename.trim())
    .filter(Boolean);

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
        body,
      };
    })
  );
}
