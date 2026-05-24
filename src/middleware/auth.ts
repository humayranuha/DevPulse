import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { StatusCodes } from "http-status-codes";

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: string;
}

const auth = (...allowedRoles: string[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const token = req.headers.authorization;

            if (!token) {
                res.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: "Unauthorized access. No token provided.",
                });
                return;
            }

            const decoded = jwt.verify(token, config.jwt_secret) as JwtPayload;

            if (!decoded.id || !decoded.role) {
                res.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: "Invalid token payload.",
                });
                return;
            }

            req.user = decoded as AuthUser;

            if (allowedRoles.length && !allowedRoles.includes(decoded.role)) {
                res.status(StatusCodes.FORBIDDEN).json({
                    success: false,
                    message: "Forbidden. Insufficient permissions.",
                });
                return;
            }

            next();
        } catch (error: any) {
            if (error.name === "JsonWebTokenError") {
                res.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: "Invalid token.",
                });
                return;
            }
            if (error.name === "TokenExpiredError") {
                res.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: "Token expired.",
                });
                return;
            }
            next(error);
        }
    };
};

export default auth;