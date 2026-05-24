import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../../db";
import config from "../../config";
import { StatusCodes } from "http-status-codes";

interface SignupPayload {
    name: string;
    email: string;
    password: string;
    role?: string;
}

interface LoginPayload {
    email: string;
    password: string;
}

const signup = async (payload: SignupPayload) => {
    const { name, email, password, role = "contributor" } = payload;

    // Validate role
    if (role !== "contributor" && role !== "maintainer") {
        const error: any = new Error("Role must be either 'contributor' or 'maintainer'");
        error.statusCode = StatusCodes.BAD_REQUEST;
        throw error;
    }

    // Check if user exists
    const existingUser = await pool.query(
        "SELECT id FROM users WHERE email = $1",
        [email]
    );

    if (existingUser.rows.length > 0) {
        const error: any = new Error("User with this email already exists");
        error.statusCode = StatusCodes.CONFLICT;
        throw error;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, config.bcrypt_salt_rounds);

    // Insert user
    const result = await pool.query(
        `INSERT INTO users (name, email, password, role) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, name, email, role, created_at, updated_at`,
        [name, email, hashedPassword, role]
    );

    return result.rows[0];
};

const login = async (payload: LoginPayload) => {
    const { email, password } = payload;

    // Get user
    const result = await pool.query(
        "SELECT id, name, email, password, role FROM users WHERE email = $1",
        [email]
    );

    if (result.rows.length === 0) {
        const error: any = new Error("Invalid email or password");
        error.statusCode = StatusCodes.UNAUTHORIZED;
        throw error;
    }

    const user = result.rows[0];

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        const error: any = new Error("Invalid email or password");
        error.statusCode = StatusCodes.UNAUTHORIZED;
        throw error;
    }

    // Generate JWT
    const token = jwt.sign(
        {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        },
        config.jwt_secret,
        { expiresIn: "7d" }
    );

    // Remove password from response
    delete user.password;

    return {
        token,
        user
    };
};

export const authService = {
    signup,
    login
};