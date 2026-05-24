import dotenv from "dotenv";
import path from "path";

dotenv.config({
    path: path.join(process.cwd(), '.env')
});

const config = {
    database_url: process.env.DATABASE_URL,
    port: process.env.PORT || 3000,
    jwt_secret: process.env.JWT_SECRET || "default_secret_change_me",
    bcrypt_salt_rounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || "10")
};

export default config;