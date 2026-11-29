import { Response } from 'express';
import { responderError } from '../helpers/errorServicio.helper';
import { AuthenticatedRequest } from '../middleware';
import * as asistenciasService from '../services/asistencias.service';
import { ConfirmarAsistenciaDatos } from '../validations';

// requireMiembro ya verificó que el usuario pertenece al grupo de la reunión (ver routes/reuniones.routes.ts).
// La lógica está en src/services/asistencias.service.ts

export async function obtenerAsistencia(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const integrantes = await asistenciasService.asistenciaDeReunion(Number(req.params.id), req.grupo!.id);
        return res.status(200).json({ integrantes });
    } catch (error) {
        return responderError(res, error, 'Error al obtener asistencia', 'No se pudo cargar la asistencia');
    }
}

export async function confirmarAsistencia(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const { estado } = req.body as ConfirmarAsistenciaDatos;
        const integrantes = await asistenciasService.confirmarAsistencia(
            Number(req.params.id),
            req.grupo!.id,
            req.grupo!.rol,
            req.user!.id,
            estado
        );
        return res.status(200).json({ integrantes });
    } catch (error) {
        return responderError(res, error, 'Error al confirmar asistencia', 'No se pudo guardar tu asistencia');
    }
}
