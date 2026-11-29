import { Response } from 'express';

export class ErrorServicio extends Error {
    constructor(
        public readonly status: number,
        mensaje: string,
        public readonly extra: Record<string, unknown> = {}
    ) {
        super(mensaje);
        this.name = 'ErrorServicio';
    }
}

export function responderError(res: Response, error: unknown, contexto: string, mensaje500: string): Response {
    if (error instanceof ErrorServicio) {
        return res.status(error.status).json({ error: error.message, ...error.extra });
    }

    console.error(`${contexto}:`, error);
    return res.status(500).json({ error: mensaje500 });
}

export const esViolacionUnica = (error: any, constraint?: string): boolean =>
    error?.code === '23505' && (constraint === undefined || error.constraint === constraint);

export const esViolacionLlaveForanea = (error: any): boolean => error?.code === '23503';
