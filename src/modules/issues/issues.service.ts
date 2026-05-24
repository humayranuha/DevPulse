import { pool } from "../../db";
import { StatusCodes } from "http-status-codes";
import type { IIssue, IReporterInfo } from "./issues.interface";

const createIssue = async (payload: Partial<IIssue>, reporter_id: number) => {
    const { title, description, type } = payload;

    // Validation
    if (!title || title.length > 150) {
        const error: any = new Error("Title is required and must be less than 150 characters");
        error.statusCode = StatusCodes.BAD_REQUEST;
        throw error;
    }

    if (!description || description.length < 20) {
        const error: any = new Error("Description is required and must be at least 20 characters");
        error.statusCode = StatusCodes.BAD_REQUEST;
        throw error;
    }

    if (!type || (type !== "bug" && type !== "feature_request")) {
        const error: any = new Error("Type must be either 'bug' or 'feature_request'");
        error.statusCode = StatusCodes.BAD_REQUEST;
        throw error;
    }

    // Verify reporter exists
    const userCheck = await pool.query("SELECT id FROM users WHERE id = $1", [reporter_id]);
    if (userCheck.rows.length === 0) {
        const error: any = new Error("Reporter not found");
        error.statusCode = StatusCodes.NOT_FOUND;
        throw error;
    }

    const result = await pool.query(
        `INSERT INTO issues (title, description, type, reporter_id) 
         VALUES ($1, $2, $3, $4) 
         RETURNING *`,
        [title, description, type, reporter_id]
    );

    return result.rows[0];
};

const getAllIssues = async (sort?: string, type?: string, status?: string) => {
    let query = "SELECT * FROM issues";
    const params: any[] = [];
    const conditions: string[] = [];

    // Apply filters
    if (type) {
        conditions.push(`type = $${params.length + 1}`);
        params.push(type);
    }

    if (status) {
        conditions.push(`status = $${params.length + 1}`);
        params.push(status);
    }

    if (conditions.length > 0) {
        query += " WHERE " + conditions.join(" AND ");
    }

    // Apply sorting
    if (sort === "oldest") {
        query += " ORDER BY created_at ASC";
    } else {
        query += " ORDER BY created_at DESC"; // newest default
    }

    const issuesResult = await pool.query(query, params);
    const issues = issuesResult.rows;

    if (issues.length === 0) {
        return [];
    }

    // Batch fetch reporter info (no JOINs as required)
    const reporterIds = [...new Set(issues.map((issue: any) => issue.reporter_id))];
    const reportersQuery = `
        SELECT id, name, role 
        FROM users 
        WHERE id = ANY($1::int[])
    `;
    const reportersResult = await pool.query(reportersQuery, [reporterIds]);
    
    const reportersMap = new Map<number, IReporterInfo>();
    reportersResult.rows.forEach((reporter: any) => {
        reportersMap.set(reporter.id, {
            id: reporter.id,
            name: reporter.name,
            role: reporter.role
        });
    });

    // Attach reporter info to each issue
    const issuesWithReporters = issues.map((issue: any) => ({
        ...issue,
        reporter: reportersMap.get(issue.reporter_id)
    }));

    return issuesWithReporters;
};

const getSingleIssue = async (id: number) => {
    const result = await pool.query("SELECT * FROM issues WHERE id = $1", [id]);

    if (result.rows.length === 0) {
        const error: any = new Error("Issue not found");
        error.statusCode = StatusCodes.NOT_FOUND;
        throw error;
    }

    const issue = result.rows[0];

    // Fetch reporter info separately
    const reporterResult = await pool.query(
        "SELECT id, name, role FROM users WHERE id = $1",
        [issue.reporter_id]
    );

    const reporter = reporterResult.rows[0] || null;

    return {
        ...issue,
        reporter: reporter ? {
            id: reporter.id,
            name: reporter.name,
            role: reporter.role
        } : null
    };
};

const updateIssue = async (id: number, payload: Partial<IIssue>, userId: number, userRole: string) => {
    // Check if issue exists
    const issueResult = await pool.query("SELECT * FROM issues WHERE id = $1", [id]);
    if (issueResult.rows.length === 0) {
        const error: any = new Error("Issue not found");
        error.statusCode = StatusCodes.NOT_FOUND;
        throw error;
    }

    const existingIssue = issueResult.rows[0];

    // Check permissions
    const isMaintainer = userRole === "maintainer";
    const isOwner = existingIssue.reporter_id === userId;
    const canEditStatus = isMaintainer;
    const canEditFields = isMaintainer || (isOwner && existingIssue.status === "open");

    if (!canEditFields && !canEditStatus) {
        const error: any = new Error("You don't have permission to update this issue");
        error.statusCode = StatusCodes.FORBIDDEN;
        throw error;
    }

    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];
    let paramCounter = 1;

    // Only allow field updates if user has permission
    if (canEditFields) {
        if (payload.title !== undefined) {
            updates.push(`title = $${paramCounter++}`);
            values.push(payload.title);
        }
        if (payload.description !== undefined) {
            updates.push(`description = $${paramCounter++}`);
            values.push(payload.description);
        }
        if (payload.type !== undefined) {
            if (payload.type !== "bug" && payload.type !== "feature_request") {
                const error: any = new Error("Type must be either 'bug' or 'feature_request'");
                error.statusCode = StatusCodes.BAD_REQUEST;
                throw error;
            }
            updates.push(`type = $${paramCounter++}`);
            values.push(payload.type);
        }
    }

    // Status update allowed only for maintainers
    if (canEditStatus && payload.status !== undefined) {
        if (payload.status !== "open" && payload.status !== "in_progress" && payload.status !== "resolved") {
            const error: any = new Error("Status must be 'open', 'in_progress', or 'resolved'");
            error.statusCode = StatusCodes.BAD_REQUEST;
            throw error;
        }
        updates.push(`status = $${paramCounter++}`);
        values.push(payload.status);
    }

    if (updates.length === 0) {
        const error: any = new Error("No valid fields to update");
        error.statusCode = StatusCodes.BAD_REQUEST;
        throw error;
    }

    values.push(id);
    const query = `
        UPDATE issues 
        SET ${updates.join(", ")} 
        WHERE id = $${paramCounter} 
        RETURNING *
    `;

    const result = await pool.query(query, values);

    // Fetch reporter info for response
    const reporterResult = await pool.query(
        "SELECT id, name, role FROM users WHERE id = $1",
        [result.rows[0].reporter_id]
    );

    return {
        ...result.rows[0],
        reporter: reporterResult.rows[0]
    };
};

const deleteIssue = async (id: number) => {
    const result = await pool.query("DELETE FROM issues WHERE id = $1 RETURNING id", [id]);

    if (result.rowCount === 0) {
        const error: any = new Error("Issue not found");
        error.statusCode = StatusCodes.NOT_FOUND;
        throw error;
    }
};

export const issuesService = {
    createIssue,
    getAllIssues,
    getSingleIssue,
    updateIssue,
    deleteIssue
};