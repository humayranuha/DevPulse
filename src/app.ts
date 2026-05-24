import express, { type Application, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import config from "./config";




import { authRoute } from "./modules/auth/auth.route";
import { issuesRoute } from "./modules/issues/issues.route";
import globalErrorHandler from "./middleware/globalErrorHandler";
import requestLogger from "./middleware/requestLogger";

const app: Application = express();

// Middleware
app.use(cors({
    origin: '*',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Routes
app.use("/api/auth", authRoute);
app.use("/api/issues", issuesRoute);

// Health check
app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "DevPulse API is running",
        data: {
            version: "1.0.0",
            status: "active"
        }
    });
});

// Global error handler (must be last)
app.use(globalErrorHandler);

export default app;