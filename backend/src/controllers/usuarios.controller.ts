import { Response } from 'express';
import { responderError } from '../helpers/errorServicio.helper';
import { AuthenticatedRequest } from '../middleware';
import * as usuariosService from '../services/usuarios.service';
import { ActualizarUsuarioDatos, CrearUsuarioDatos } from '../validations';

// Gestión de usuarios: solo el administrador del sistema (ver requireAdminSistema).
// La lógica está en src/services/usuarios.service.ts

// Datos del usuario con sesión iniciada (cualquier usuario). El frontend lo usa para saber si mostrar "Usuarios".
export async function obtenerUsuarioActual(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const usuario = await usuariosService.obtenerUsuario(req.user!.id);
        return res.status(200).json({ usuario });
    } catch (error) {
        return responderError(res, error, 'Error al obtener el usuario actual', 'No se pudo obtener el usuario');
    }
}

export async function listarUsuarios(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const usuarios = await usuariosService.listarUsuarios();
        return res.status(200).json({ usuarios });
    } catch (error) {
        return responderError(res, error, 'Error al listar usuarios', 'No se pudieron cargar los usuarios');
    }
}

export async function verUsuario(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const usuario = await usuariosService.obtenerUsuarioConGrupos(Number(req.params.id));
        return res.status(200).json({ usuario });
    } catch (error) {
        return responderError(res, error, 'Error al ver usuario', 'No se pudo cargar el usuario');
    }
}

export async function crearUsuario(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const usuario = await usuariosService.crearUsuario(req.body as CrearUsuarioDatos, req.user!.id);
        return res.status(201).json({ usuario });
    } catch (error) {
        return responderError(res, error, 'Error al crear usuario', 'No se pudo crear el usuario');
    }
}

export async function actualizarUsuario(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        const usuario = await usuariosService.actualizarUsuario(
            Number(req.params.id),
            req.body as ActualizarUsuarioDatos,
            req.user!.id
        );
        return res.status(200).json({ usuario });
    } catch (error) {
        return responderError(res, error, 'Error al actualizar usuario', 'No se pudo actualizar el usuario');
    }
}

export async function eliminarUsuario(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
        await usuariosService.eliminarUsuario(Number(req.params.id), req.user!.id);
        return res.status(204).send();
    } catch (error) {
        return responderError(res, error, 'Error al eliminar usuario', 'No se pudo eliminar el usuario');
    }
}
