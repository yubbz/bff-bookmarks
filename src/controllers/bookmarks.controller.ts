import { Request, Response } from "express";

export async function bookmarks(req: Request, res: Response): Promise<Response> {
  try {
    const response = await fetch("http://192.168.120.81:28084/Bookmarks");

    if (!response.ok) {
      return res.status(response.status).json({
        message: "Failed to fetch bookmarks",
      });
    }

    const data = await response.json();

    // Normalize to match your existing structure
    return res.json({
      sections: data,
    });
  } catch (error) {
    console.error("Error fetching bookmarks:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}