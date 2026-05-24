import type { Request, Response } from "express";
import { issuesService } from "./issues.service";
import { sendSuccess, sendError } from "../../utils/response";
import { StatusCodes } from "http-status-codes";

const createIssue = async (req: Request, res: Response) => {
    try {
        const reporter_id = req.user!.id;
        const result = await issuesService.createIssue(req.body, reporter_id);
        sendSuccess(res, StatusCodes.CREATED, "Issue created successfully", result);
    } catch (error: any) {
        sendError(res, error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR, error.message, error.errors);
    }
};

const getAllIssues = async (req: Request, res: Response) => {
    try {
        const { sort, type, status } = req.query;
        
        // Convert to string or undefined
        const sortParam = typeof sort === 'string' ? sort : undefined;
        const typeParam = typeof type === 'string' ? type : undefined;
        const statusParam = typeof status === 'string' ? status : undefined;
        
        const result = await issuesService.getAllIssues(
            sortParam,
            typeParam,
            statusParam
        );
        sendSuccess(res, StatusCodes.OK, "Issues retrieved successfully", result);
    } catch (error: any) {
        sendError(res, error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR, error.message, error.errors);
    }
};

const getSingleIssue = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await issuesService.getSingleIssue(parseInt(id as string));
        sendSuccess(res, StatusCodes.OK, "Issue retrieved successfully", result);
    } catch (error: any) {
        sendError(res, error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR, error.message, error.errors);
    }
};

const updateIssue = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user!.id;
        const userRole = req.user!.role;
        
        const result = await issuesService.updateIssue(
            parseInt(id as string),
            req.body,
            userId,
            userRole
        );
        sendSuccess(res, StatusCodes.OK, "Issue updated successfully", result);
    } catch (error: any) {
        sendError(res, error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR, error.message, error.errors);
    }
};

const deleteIssue = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await issuesService.deleteIssue(parseInt(id as string));
        sendSuccess(res, StatusCodes.OK, "Issue deleted successfully", null);
    } catch (error: any) {
        sendError(res, error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR, error.message, error.errors);
    }
};

export const issuesController = {
    createIssue,
    getAllIssues,
    getSingleIssue,
    updateIssue,
    deleteIssue
};