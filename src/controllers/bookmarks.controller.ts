import { Request, Response } from "express";
import { bookmarksData } from "../data/bookmarks.data";

export function bookmarks(req: Request, res: Response): Response {
  return res.json(bookmarksData);
}