import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

function obligatoria(nombre: string): string {
    const valor = process.env[nombre];

    if (!valor) {
        throw new Error(`Falta la variable de entorno ${nombre} en el archivo .env`);
    }

    return valor;
}

function opcional(nombre: string, valorPorDefecto = ''): string {
    return process.env[nombre] || valorPorDefecto;
}

export const PORT = Number(opcional('PORT', '3001'));

export const FRONTEND_DIR = opcional('FRONTEND_DIR');

export const DB_HOST = opcional('HOST', 'localhost');
export const DB_PORT = Number(opcional('DB_PORT', '5432'));
export const DB_USERNAME = obligatoria('DB_USERNAME');
export const DB_PASSWORD = obligatoria('PASSWORD');
export const DB_DATABASE = obligatoria('DATABASE');

export const JWT_SECRET = obligatoria('JWT_SECRET');
export const JWT_EXPIRES_IN = '8h';

export const APP_URL = opcional('APP_URL');

export const SMTP_HOST = opcional('SMTP_HOST');
export const SMTP_PORT = Number(opcional('SMTP_PORT', '587'));
export const SMTP_USER = opcional('SMTP_USER');
export const SMTP_PASS = opcional('SMTP_PASS');
export const SMTP_FROM = opcional('SMTP_FROM', SMTP_USER);
export const SMTP_CONFIGURADO = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);
