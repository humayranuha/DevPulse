import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";

const requestLogger = (req: Request, res: Response, next: NextFunction) => {
    const log = `${new Date().toISOString()} - ${req.method} - ${req.url}\n`;
    
    // Console log
    console.log(`${req.method} ${req.url}`);
    
    // File log (optional, maintain demo style)
    const logPath = path.join(process.cwd(), "requests.log");
    fs.appendFile(logPath, log, (err) => {
        if (err) console.error("Log write error:", err);
    });
    
    next();
};

export default requestLogger;