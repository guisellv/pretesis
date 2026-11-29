import { Response } from 'express';

// Error esperado de una regla de negocio (ej. "el usuario no existe").
// Lo lanza un servicio y el controlador lo responde tal cual con responderError.
// `extra` se agrega al JSON de la respuesta (ej. { choques } al crear una reunión).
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

// Un ErrorServicio se responde con su estado y mensaje.
// Cualquier otro error es inesperado: se registra en consola y se responde 500 con un mensaje genérico.
export function responderError(res: Response, error: unknown, contexto: string, mensaje500: string): Response {
    if (error instanceof ErrorServicio) {
        return res.status(error.status).json({ error: error.message, ...error.extra });
    }

    console.error(`${contexto}:`, error);
    return res.status(500).json({ error: mensaje500 });
}

// Códigos de error de PostgreSQL que se traducen a mensajes para el usuario
export const esViolacionUnica = (error: any, constraint?: string): boolean =>
    error?.code === '23505' && (constraint === undefined || error.constraint === constraint);

export const esViolacionLlaveForanea = (error: any): boolean => error?.code === '23503';
