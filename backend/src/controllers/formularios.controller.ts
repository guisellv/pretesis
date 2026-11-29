import { Response } from 'express';
import { responderError } from '../helpers/errorServicio.helper';
import { AuthenticatedRequest } from '../middleware';
import * as formulariosService from '../services/formularios.service';
import { GuardarFormularioDatos } from '../validations';


export async function obtenerFormulario(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const { formulario, historial } = await formulariosService.obtenerFormulario(Number(req.params.id));
        return res.status(200).json({ formulario, historial });
    } catch (error) {
        return responderError(res, error, 'Error al obtener formulario', 'No se pudo cargar el formulario');
    }
}

export async function guardarFormulario(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const { contenido } = req.body as GuardarFormularioDatos;
        const { formulario, historial } = await formulariosService.guardarFormulario(
            Number(req.params.id),
            req.user!.id,
            contenido
        );
        return res.status(200).json({ formulario, historial });
    } catch (error) {
        return responderError(res, error, 'Error al guardar formulario', 'No se pudo guardar el formulario');
    }
}
