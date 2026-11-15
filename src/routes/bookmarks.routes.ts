import { Router } from "express";
import { bookmarks, internalBookmarks } from "../controllers/bookmarks.controller";

class BookmarksRoutes {
  router = Router();

  constructor() {
    this.intializeRoutes();
  }

  intializeRoutes() {
    this.router.get("/", bookmarks);
    this.router.get("/internal", internalBookmarks);
  }
}

export default new BookmarksRoutes().router;