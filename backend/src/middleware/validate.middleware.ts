import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';

type Esquemas = {
    params?: ZodType;
    query?: ZodType;
    body?: ZodType;
};

export function validar(esquemas: Esquemas) {
    return (req: Request, res: Response, next: NextFunction): Response | void => {
        for (const parte of ['params', 'query', 'body'] as const) {
            const esquema = esquemas[parte];
            if (!esquema) continue;

            const resultado = esquema.safeParse(req[parte] ?? {});

            if (!resultado.success) {
                return res.status(400).json({
                    error: resultado.error.issues[0].message,
                    detalles: resultado.error.issues.map((issue) => ({
                        campo: issue.path.join('.'),
                        mensaje: issue.message,
                    })),
                });
            }

            Object.defineProperty(req, parte, {
                value: resultado.data,
                writable: true,
                configurable: true,
                enumerable: true,
            });
        }

        next();
    };
}
