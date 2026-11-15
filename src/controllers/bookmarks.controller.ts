import { Request, Response } from "express";
import { isHomeRequest } from "../services/home-network";

const API_URL = (process.env.API_URL ?? "http://192.168.120.81:28084").replace(/\/+$/, "");

interface ApiBookmark {
  name: string;
  url: string;
  ip: string | null;
  internalOnly?: boolean;
}

interface ApiGroup {
  header: string;
  items: ApiBookmark[];
}

async function fetchGroups(): Promise<ApiGroup[]> {
  const response = await fetch(`${API_URL}/Bookmarks`);
  if (!response.ok) {
    throw new Error(`API responded ${response.status}`);
  }
  return (await response.json()) as ApiGroup[];
}

/** Public view: no internal-only bookmarks, no IPs, no empty groups. */
function toPublic(groups: ApiGroup[]) {
  return groups
    .map((group) => ({
      header: group.header,
      // Fail closed: anything not explicitly public is treated as internal.
      items: group.items
        .filter((item) => item.internalOnly === false)
        .map(({ name, url }) => ({ name, url, ip: null })),
    }))
    .filter((group) => group.items.length > 0);
}

function toFull(groups: ApiGroup[]) {
  return groups.map((group) => ({
    header: group.header,
    items: group.items.map(({ name, url, ip }) => ({ name, url, ip })),
  }));
}

async function respond(res: Response, build: (groups: ApiGroup[]) => unknown): Promise<Response> {
  try {
    const groups = await fetchGroups();
    return res.json({ sections: build(groups) });
  } catch (error) {
    console.error("Error fetching bookmarks:", error);
    return res.status(502).json({ message: "Failed to fetch bookmarks" });
  }
}

/** GET /api/bookmarks — safe for anyone. */
export async function bookmarks(req: Request, res: Response): Promise<Response> {
  res.set("Cache-Control", "no-cache");
  return respond(res, toPublic);
}

/** GET /api/bookmarks/internal — full list, home network only; 404 otherwise. */
export async function internalBookmarks(req: Request, res: Response): Promise<Response> {
  res.set("Cache-Control", "private, no-store");
  res.set("Vary", "*");
  if (!isHomeRequest(req)) {
    return res.status(404).json({ message: "Not found" });
  }
  return respond(res, toFull);
}
