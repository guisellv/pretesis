import { Response } from 'express';
import { responderError } from '../helpers/errorServicio.helper';
import { AuthenticatedRequest } from '../middleware';
import * as gruposService from '../services/grupos.service';
import { ActualizarGrupoDatos, ActualizarRolDatos, CrearGrupoDatos, UnirseGrupoDatos } from '../validations';

// Los permisos se validan antes de llegar aquí (requireMiembro / requireAdmin, ver routes/grupos.routes.ts).
// La lógica está en src/services/grupos.service.ts

export async function listarGrupos(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const grupos = await gruposService.listarGrupos(req.user!.id);
        return res.status(200).json({ grupos });
    } catch (error) {
        return responderError(res, error, 'Error al listar grupos', 'No se pudieron cargar los grupos');
    }
}

export async function crearGrupo(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const { nombre } = req.body as CrearGrupoDatos;
        const grupo = await gruposService.crearGrupo(nombre, req.user!.id);
        return res.status(201).json({ mensaje: 'Grupo creado exitosamente', grupo });
    } catch (error) {
        return responderError(res, error, 'Error al crear grupo', 'No se pudo crear el grupo');
    }
}

export async function unirseGrupo(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const { codigo_acceso } = req.body as UnirseGrupoDatos;
        const grupo = await gruposService.unirseGrupo(codigo_acceso, req.user!.id);
        return res.status(200).json({ mensaje: `Te has unido exitosamente a: ${grupo.nombre}`, grupo });
    } catch (error) {
        return responderError(res, error, 'Error al unirse al grupo', 'Error al unirse al grupo');
    }
}

// requireAdmin
export async function actualizarGrupo(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const { nombre } = req.body as ActualizarGrupoDatos;
        const grupo = await gruposService.renombrarGrupo(req.grupo!.id, nombre, req.user!.id);
        return res.status(200).json({ grupo });
    } catch (error) {
        return responderError(res, error, 'Error al actualizar grupo', 'No se pudo actualizar el grupo');
    }
}

// requireAdmin
export async function eliminarGrupo(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        await gruposService.eliminarGrupo(req.grupo!.id, req.user!.id);
        return res.status(204).send();
    } catch (error) {
        return responderError(res, error, 'Error al eliminar grupo', 'No se pudo eliminar el grupo');
    }
}

// requireMiembro
export async function salirDelGrupo(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        await gruposService.salirDelGrupo(req.grupo!.id, req.grupo!.rol, req.user!.id);
        return res.status(204).send();
    } catch (error) {
        return responderError(res, error, 'Error al salir del grupo', 'No se pudo salir del grupo');
    }
}

// requireAdmin
export async function quitarIntegrante(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const grupo = await gruposService.quitarIntegrante(req.grupo!.id, Number(req.params.usuarioId), req.user!.id);
        return res.status(200).json({ grupo });
    } catch (error) {
        return responderError(res, error, 'Error al quitar integrante', 'No se pudo quitar al integrante');
    }
}

// requireAdmin
export async function regenerarCodigo(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const grupo = await gruposService.regenerarCodigo(req.grupo!.id, req.user!.id);
        return res.status(200).json({ grupo });
    } catch (error) {
        return responderError(res, error, 'Error al regenerar el código', 'No se pudo regenerar el código');
    }
}

// requireMiembro
export async function listarIntegrantes(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const integrantes = await gruposService.listarIntegrantes(req.grupo!.id);
        return res.status(200).json({ integrantes });
    } catch (error) {
        return responderError(res, error, 'Error al listar integrantes', 'No se pudieron cargar los integrantes');
    }
}

// requireAdmin
export async function actualizarRolIntegrante(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const { rol } = req.body as ActualizarRolDatos;
        const integrante = await gruposService.actualizarRolIntegrante(
            req.grupo!.id,
            Number(req.params.usuarioId),
            rol,
            req.user!.id
        );
        return res.status(200).json({ integrante });
    } catch (error) {
        return responderError(res, error, 'Error al actualizar el rol del integrante', 'No se pudo actualizar el rol del integrante');
    }
}
