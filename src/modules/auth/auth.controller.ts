import type { Request, Response } from "express";
import { authService } from "./auth.service";
import { sendSuccess, sendError } from "../../utils/response";
import { StatusCodes } from "http-status-codes";

const signup = async (req: Request, res: Response) => {
    try {
        const result = await authService.signup(req.body);
        sendSuccess(res, StatusCodes.CREATED, "User registered successfully", result);
    } catch (error: any) {
        sendError(res, error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR, error.message, error.errors);
    }
};

const login = async (req: Request, res: Response) => {
    try {
        const result = await authService.login(req.body);
        sendSuccess(res, StatusCodes.OK, "Login successful", result);
    } catch (error: any) {
        sendError(res, error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR, error.message, error.errors);
    }
};

export const authController = {
    signup,
    login
};