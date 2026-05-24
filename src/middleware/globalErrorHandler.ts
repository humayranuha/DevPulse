import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    console.error("Error:", err.stack || err.message);

    // Handle specific error types
    if (err.code === "23505") { // PostgreSQL unique violation
        res.status(StatusCodes.CONFLICT).json({
            success: false,
            message: "Duplicate entry. This email already exists.",
            errors: err.detail
        });
        return;
    }

    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: err.message || "Internal Server Error",
        errors: process.env.NODE_ENV === "development" ? err.stack : undefined
    });
};

export default globalErrorHandler;