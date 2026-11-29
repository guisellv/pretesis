import { Response } from 'express';
import { responderError } from '../helpers/errorServicio.helper';
import { AuthenticatedRequest } from '../middleware';
import * as reunionesService from '../services/reuniones.service';
import { ActualizarReunionDatos, CrearReunionDatos } from '../validations';

// Los datos que llegan ya están validados por src/validations/reunion.validation.ts
// y los permisos por requireMiembro / requireAdmin (ver routes/reuniones.routes.ts).
// La lógica está en src/services/reuniones.service.ts

export async function listarReuniones(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const reuniones = await reunionesService.listarReuniones(req.grupo!.id);
        return res.status(200).json({ reuniones });
    } catch (error) {
        return responderError(res, error, 'Error al listar reuniones', 'No se pudieron cargar las reuniones');
    }
}

export async function listarMisReuniones(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const reuniones = await reunionesService.listarMisReuniones(req.user!.id);
        return res.status(200).json({ reuniones });
    } catch (error) {
        return responderError(res, error, 'Error al listar mis reuniones', 'No se pudieron cargar las reuniones');
    }
}

export async function crearReunion(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const reunion = await reunionesService.crearReunion(req.grupo!.id, req.body as CrearReunionDatos, req.user!.id);
        return res.status(201).json({ reunion });
    } catch (error) {
        return responderError(res, error, 'Error al crear reunión', 'No se pudo crear la reunión');
    }
}

export async function actualizarReunion(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const reunion = await reunionesService.actualizarReunion(
            Number(req.params.id),
            req.grupo!.id,
            req.body as ActualizarReunionDatos,
            req.user!.id
        );
        return res.status(200).json({ reunion });
    } catch (error) {
        return responderError(res, error, 'Error al actualizar reunión', 'No se pudo actualizar la reunión');
    }
}

export async function eliminarReunion(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        await reunionesService.eliminarReunion(Number(req.params.id), req.user!.id);
        return res.status(204).send();
    } catch (error) {
        return responderError(res, error, 'Error al eliminar reunión', 'No se pudo eliminar la reunión');
    }
}
