import { pool } from '../config/database';
import { encryptPassword } from '../helpers/bcrypt.helper';
import { ErrorServicio, esViolacionUnica } from '../helpers/errorServicio.helper';
import { notificarCuentaCreada, notificarCuentaEliminada, notificarCuentaModificada } from '../helpers/notificaciones.helper';
import { ActualizarUsuarioDatos, CrearUsuarioDatos } from '../validations';

// Gestión de usuarios. Nunca se devuelve el hash de la contraseña.

type UsuarioPublico = {
    id: number;
    nombre: string;
    correo: string;
    rol: string;
    creado_en: Date;
    actualizado_en: Date;
    cantidad_grupos: number;
};

const SELECT_USUARIO = `
    SELECT u.id, u."nombreCompleto" AS nombre, u.email AS correo, u.rol, u.creado_en, u.actualizado_en,
           (SELECT COUNT(*)::int FROM usuarios_grupos ug WHERE ug.usuario_id = u.id) AS cantidad_grupos
    FROM users u`;

const correoRepetido = () => new ErrorServicio(400, 'Este correo ya está registrado');
const usuarioNoExiste = () => new ErrorServicio(404, 'El usuario no existe');

async function buscarUsuario(id: number): Promise<UsuarioPublico | undefined> {
    const result = await pool.query<UsuarioPublico>(`${SELECT_USUARIO} WHERE u.id = $1`, [id]);
    return result.rows[0];
}

export async function obtenerUsuario(id: number): Promise<UsuarioPublico> {
    const usuario = await buscarUsuario(id);
    if (!usuario) throw usuarioNoExiste();
    return usuario;
}

export async function listarUsuarios(): Promise<UsuarioPublico[]> {
    const result = await pool.query<UsuarioPublico>(`${SELECT_USUARIO} ORDER BY u.creado_en, u.id`);
    return result.rows;
}

// Datos del usuario y los grupos a los que pertenece con su rol en cada uno
export async function obtenerUsuarioConGrupos(id: number) {
    const usuario = await obtenerUsuario(id);

    const grupos = await pool.query<{ id: number; nombre: string; rol: string }>(
        `SELECT g.id, g.nombre, ug.rol
         FROM usuarios_grupos ug
         INNER JOIN grupos g ON g.id = ug.grupo_id
         WHERE ug.usuario_id = $1
         ORDER BY g.nombre`,
        [id]
    );

    return { ...usuario, grupos: grupos.rows };
}

export async function crearUsuario({ nombre, correo, clave, rol }: CrearUsuarioDatos, actorId: number) {
    const claveHash = await encryptPassword(clave);
    let id: number;

    try {
        const result = await pool.query<{ id: number }>(
            `INSERT INTO users ("nombreCompleto", email, clave, rol)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [nombre, correo, claveHash, rol]
        );
        id = result.rows[0].id;
    } catch (error) {
        if (esViolacionUnica(error)) throw correoRepetido();
        throw error;
    }

    notificarCuentaCreada({ nombre, correo, rol }, actorId);

    return obtenerUsuario(id);
}

export async function actualizarUsuario(id: number, { nombre, correo, rol, clave }: ActualizarUsuarioDatos, actorId: number) {
    // Evita que el administrador se quite a sí mismo el permiso y nadie pueda gestionar usuarios
    if (id === actorId && rol !== 'admin') {
        throw new ErrorServicio(400, 'No puedes quitarte a ti mismo el rol de administrador');
    }

    const anterior = await buscarUsuario(id);
    const claveHash = clave ? await encryptPassword(clave) : null;
    let filas: number;

    try {
        const result = await pool.query(
            `UPDATE users
             SET "nombreCompleto" = $1, email = $2, rol = $3,
                 clave = COALESCE($4, clave), actualizado_en = NOW()
             WHERE id = $5`,
            [nombre, correo, rol, claveHash, id]
        );
        filas = result.rowCount ?? 0;
    } catch (error) {
        if (esViolacionUnica(error)) throw correoRepetido();
        throw error;
    }

    if (filas === 0) throw usuarioNoExiste();

    if (anterior) notificarCuentaModificada(anterior, { nombre, correo, rol }, Boolean(clave), actorId);

    return obtenerUsuario(id);
}

export async function eliminarUsuario(id: number, actorId: number): Promise<void> {
    if (id === actorId) {
        throw new ErrorServicio(400, 'No puedes eliminar tu propia cuenta');
    }

    // Si el usuario administra algún grupo, ese grupo quedaría sin administrador
    const administra = await pool.query<{ nombre: string }>(
        `SELECT g.nombre
         FROM usuarios_grupos ug
         INNER JOIN grupos g ON g.id = ug.grupo_id
         WHERE ug.usuario_id = $1 AND LOWER(ug.rol) = 'administrador'
         ORDER BY g.nombre`,
        [id]
    );

    if ((administra.rowCount ?? 0) > 0) {
        const nombres = administra.rows.map((grupo) => grupo.nombre).join(', ');
        throw new ErrorServicio(409, `No se puede eliminar: es administrador de ${nombres}. Primero hay que eliminar esos grupos.`);
    }

    const result = await pool.query<{ nombre: string; correo: string }>(
        'DELETE FROM users WHERE id = $1 RETURNING "nombreCompleto" AS nombre, email AS correo',
        [id]
    );

    if ((result.rowCount ?? 0) === 0) throw usuarioNoExiste();

    notificarCuentaEliminada(result.rows[0]);
}
