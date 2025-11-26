import express, { Application } from "express";
import cors, { CorsOptions } from "cors";
import Routes from "./routes";

export default class Server {
  constructor(app: Application) {
    this.config(app);
    new Routes(app);
  }

  private config(app: Application): void {
    const corsOptions: CorsOptions = {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);

        // Allow all localhost ports
        if (/^http:\/\/localhost:\d+$/.test(origin)) {
          return callback(null, true);
        }

        // Allow any subdomain of yubbz.co.za
        if (/^https?:\/\/([a-zA-Z0-9-]+\.)?yubbz\.co\.za$/.test(origin)) {
          return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
      },
    };

    app.use(cors(corsOptions));
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
  }
}
