import { Request, Response } from 'express';
import { responderError } from '../helpers/errorServicio.helper';
import * as loginService from '../services/login.service';
import { LoginDatos, RegistroDatos, RestablecerClaveDatos, SolicitarRecuperacionDatos } from '../validations';

// Los datos que llegan ya están validados por src/validations/auth.validation.ts.
// La lógica está en src/services/login.service.ts

export async function registrarUsuario(req: Request, res: Response): Promise<any> {
    try {
        const usuario = await loginService.registrarUsuario(req.body as RegistroDatos);
        return res.status(201).json({ mensaje: 'Usuario registrado exitosamente', usuario });
    } catch (error) {
        return responderError(res, error, 'Error al registrar usuario', 'Error interno del servidor');
    }
}

export async function solicitarRecuperacion(req: Request, res: Response): Promise<any> {
    try {
        const { correo } = req.body as SolicitarRecuperacionDatos;
        await loginService.solicitarRecuperacion(correo);

        // Se responde igual exista o no el correo, para no revelar qué cuentas existen.
        return res.status(200).json({
            mensaje: 'Si el correo está registrado, te enviamos un código para recuperar la contraseña'
        });
    } catch (error) {
        return responderError(res, error, 'Error al solicitar recuperación', 'No se pudo enviar el código de recuperación');
    }
}

export async function restablecerClave(req: Request, res: Response): Promise<any> {
    try {
        await loginService.restablecerClave(req.body as RestablecerClaveDatos);
        return res.status(200).json({ mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' });
    } catch (error) {
        return responderError(res, error, 'Error al restablecer contraseña', 'No se pudo restablecer la contraseña');
    }
}

export async function iniciarSesion(req: Request, res: Response): Promise<any> {
    try {
        const { token, usuario } = await loginService.iniciarSesion(req.body as LoginDatos);
        return res.status(200).json({ mensaje: 'Inicio de sesión exitoso', token, usuario });
    } catch (error) {
        return responderError(res, error, 'Error al iniciar sesión', 'Error al iniciar sesión');
    }
}
