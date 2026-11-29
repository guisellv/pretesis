import { randomInt } from 'crypto';
import { pool } from '../config/database';
import { RecuperacionClave, Usuario } from '../entities';
import { comparePassword, encryptPassword } from '../helpers/bcrypt.helper';
import { ErrorServicio, esViolacionUnica } from '../helpers/errorServicio.helper';
import { generarToken } from '../helpers/jwt.helper';
import { enviarCodigoRecuperacion } from '../helpers/mail.helper';
import { notificarCuentaCreada } from '../helpers/notificaciones.helper';
import { LoginDatos, RegistroDatos, RestablecerClaveDatos } from '../validations';

const MINUTOS_VIGENCIA_CODIGO = 15;
const MAX_INTENTOS_CODIGO = 5;

function generarCodigoRecuperacion(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export async function registrarUsuario({ nombre, correo, clave }: RegistroDatos) {
    const claveHash = await encryptPassword(clave);

    let usuario: { id: number; nombre: string; correo: string };

    try {
        const result = await pool.query<{ id: number; nombre: string; correo: string }>(
            `INSERT INTO users ("nombreCompleto", email, clave, rol)
             VALUES ($1, $2, $3, 'usuario')
             RETURNING id, "nombreCompleto" AS nombre, email AS correo`,
            [nombre, correo, claveHash]
        );
        usuario = result.rows[0];
    } catch (error) {
        if (esViolacionUnica(error)) throw new ErrorServicio(400, 'Este correo ya está registrado');
        throw error;
    }

    notificarCuentaCreada({ ...usuario, rol: 'usuario' }, null);

    return usuario;
}

// No avisa si el correo no existe, para no revelar qué cuentas hay registradas
export async function solicitarRecuperacion(correo: string): Promise<void> {
    const result = await pool.query<Pick<Usuario, 'id' | 'email'>>('SELECT id, email FROM users WHERE email = $1', [correo]);
    const usuario = result.rows[0];

    if (!usuario) return;

    const codigo = generarCodigoRecuperacion();
    const codigoHash = await encryptPassword(codigo);

    await pool.query(
        'UPDATE recuperacion_clave SET usado = TRUE WHERE usuario_id = $1 AND usado = FALSE',
        [usuario.id]
    );
    await pool.query(
        `INSERT INTO recuperacion_clave (usuario_id, codigo_hash, expira_en)
         VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval)`,
        [usuario.id, codigoHash, String(MINUTOS_VIGENCIA_CODIGO)]
    );

    await enviarCodigoRecuperacion(usuario.email, codigo);
}

export async function restablecerClave({ correo, codigo, nuevaClave }: RestablecerClaveDatos): Promise<void> {
    const result = await pool.query<Pick<RecuperacionClave, 'id' | 'codigo_hash' | 'intentos' | 'usuario_id'>>(
        `SELECT r.id, r.codigo_hash, r.intentos, r.usuario_id
         FROM recuperacion_clave r
         INNER JOIN users u ON u.id = r.usuario_id
         WHERE u.email = $1 AND r.usado = FALSE AND r.expira_en > NOW()
         ORDER BY r.creado_en DESC
         LIMIT 1`,
        [correo]
    );

    const solicitud = result.rows[0];
    const codigoInvalido = new ErrorServicio(400, 'El código es inválido o ya venció');

    if (!solicitud || solicitud.intentos >= MAX_INTENTOS_CODIGO) {
        throw codigoInvalido;
    }

    if (!(await comparePassword(codigo, solicitud.codigo_hash))) {
        await pool.query('UPDATE recuperacion_clave SET intentos = intentos + 1 WHERE id = $1', [solicitud.id]);
        throw codigoInvalido;
    }

    const claveHash = await encryptPassword(nuevaClave);

    await pool.query('UPDATE users SET clave = $1 WHERE id = $2', [claveHash, solicitud.usuario_id]);
    await pool.query('UPDATE recuperacion_clave SET usado = TRUE WHERE usuario_id = $1', [solicitud.usuario_id]);
}

export async function iniciarSesion({ correo, clave }: LoginDatos) {
    const result = await pool.query<Usuario>('SELECT * FROM users WHERE email = $1', [correo]);
    const usuario = result.rows[0];

    // Mismo mensaje si no existe el correo o si la clave es incorrecta
    if (!usuario || !(await comparePassword(clave, usuario.clave))) {
        throw new ErrorServicio(401, 'Correo o contraseña incorrectos');
    }

    return {
        token: generarToken(usuario.id),
        usuario: { id: usuario.id, nombre: usuario.nombreCompleto },
    };
}
