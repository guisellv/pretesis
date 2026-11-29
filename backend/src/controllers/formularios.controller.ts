import { Response } from 'express';
import { responderError } from '../helpers/errorServicio.helper';
import { AuthenticatedRequest } from '../middleware';
import * as formulariosService from '../services/formularios.service';
import { GuardarFormularioDatos } from '../validations';

// Los permisos se validan antes de llegar aquí (ver routes/reuniones.routes.ts):
// - requireMiembro: cualquier integrante del grupo puede leer el formulario
// - requireEditorFormulario: solo administrador o secretaria pueden guardarlo
// El contenido ya viene validado por src/validations/formulario.validation.ts.
// La lógica está en src/services/formularios.service.ts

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
