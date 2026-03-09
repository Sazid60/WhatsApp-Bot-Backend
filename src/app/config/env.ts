import dotenv from 'dotenv';
dotenv.config();

interface IEnvConfig {
    PORT: string;
    DB_URL: string;
    NODE_ENV: "development" | "production" | "test";
    EXPRESS_SESSION_SECRET: string;
    FRONTEND_URL: string;
    CLOUDINARY_CLOUD_NAME: string;
    CLOUDINARY_API_KEY: string;
    CLOUDINARY_API_SECRET: string;
    WHATSAPP_SESSION_PATH: string;
}


const loadEnvVariables = (): IEnvConfig => {

    const isTest = process.env.NODE_ENV === "test";

    const required: string[] = [
        "PORT", "DB_URL", "NODE_ENV", "BCRYPT_SALT_ROUND",
        "JWT_ACCESS_EXPIRES", "JWT_ACCESS_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD",
        "JWT_REFRESH_SECRET", "JWT_REFRESH_EXPIRES", "EXPRESS_SESSION_SECRET",
        "FRONTEND_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET",
        "WHATSAPP_SESSION_PATH"
    ];

    if (!isTest) {
        required.forEach((key) => {
            if (!process.env[key]) {
                throw new Error(`Missing required environment variable: ${key}`);
            }
        });
    }

    return {
        PORT: process.env.PORT as string,
        DB_URL: process.env.DB_URL as string,
        NODE_ENV: (process.env.NODE_ENV as "development" | "production" | "test"),
        EXPRESS_SESSION_SECRET: process.env.EXPRESS_SESSION_SECRET as string,
        FRONTEND_URL: process.env.FRONTEND_URL as string,
        WHATSAPP_SESSION_PATH: process.env.WHATSAPP_SESSION_PATH as string,
        CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME as string,
        CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY as string,
        CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET as string,
    };
}


export const envVars = loadEnvVariables();
