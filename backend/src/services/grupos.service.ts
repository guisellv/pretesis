import { pool } from '../config/database';
import { Grupo, RolGrupo } from '../entities';
import { generarCodigoGrupo, largoParaIntento } from '../helpers/codigoGrupo.helper';
import { ErrorServicio, esViolacionLlaveForanea, esViolacionUnica } from '../helpers/errorServicio.helper';
import { hoyLocal } from '../helpers/fecha.helper';
import {
    correosDelGrupo,
    notificarCambioRol,
    notificarGrupoEliminado,
    notificarGrupoRenombrado,
    notificarIntegranteQuitado,
    notificarIntegranteSalio,
    notificarNuevoIntegrante,
} from '../helpers/notificaciones.helper';

const MAX_INTENTOS_CODIGO = 15;
const CONSTRAINT_CODIGO = 'grupos_codigo_acceso_key';

type GrupoDelUsuario = Grupo & { rol: RolGrupo; cantidad_integrantes: number };
type Integrante = { id: number; nombre: string; rol: RolGrupo };

// Datos de un grupo tal como se muestran en la tabla de grupos (incluye el rol del usuario y la cantidad de integrantes)
const SELECT_GRUPO = `
    SELECT g.id, g.nombre, g.codigo_acceso, g.creado_en, g.actualizado_en, ug.rol,
           (SELECT COUNT(*)::int FROM usuarios_grupos x WHERE x.grupo_id = g.id) AS cantidad_integrantes
    FROM grupos g
    INNER JOIN usuarios_grupos ug ON ug.grupo_id = g.id`;

const integranteNoExiste = () => new ErrorServicio(404, 'El integrante no existe en este grupo');
const sinCodigoUnico = (mensaje: string) => new ErrorServicio(500, mensaje);

export async function obtenerGrupoDelUsuario(grupoId: number, usuarioId: number): Promise<GrupoDelUsuario> {
    const result = await pool.query<GrupoDelUsuario>(
        `${SELECT_GRUPO} WHERE g.id = $1 AND ug.usuario_id = $2`,
        [grupoId, usuarioId]
    );

    return result.rows[0];
}

// Le pone un código nuevo y único al grupo, con la fecha de hoy.
// - manual (el administrador pulsó "Regenerar"): siempre lo cambia y marca el grupo como modificado.
// - automático (cambio diario): solo lo cambia si sigue siendo de un día anterior, por si otra
//   petición ya lo renovó al mismo tiempo; no toca la fecha de modificación del grupo.
async function asignarCodigoNuevo(grupoId: number, manual: boolean): Promise<void> {
    const hoy = hoyLocal();

    for (let intento = 0; intento < MAX_INTENTOS_CODIGO; intento++) {
        const codigo = generarCodigoGrupo(largoParaIntento(intento));

        try {
            await pool.query(
                `UPDATE grupos
                 SET codigo_acceso = $1,
                     codigo_generado_el = $2,
                     actualizado_en = CASE WHEN $4::boolean THEN NOW() ELSE actualizado_en END
                 WHERE id = $3 AND ($4::boolean OR codigo_generado_el < $2::date)`,
                [codigo, hoy, grupoId, manual]
            );
            return;
        } catch (error) {
            // Código repetido: se intenta con otro
            if (esViolacionUnica(error, CONSTRAINT_CODIGO)) continue;
            throw error;
        }
    }

    throw sinCodigoUnico('No se pudo generar un código único. Inténtalo nuevamente');
}

// El código de acceso de cada grupo cambia todos los días para que no sirva si se filtra.
// No hay una tarea programada: se renuevan los códigos de días anteriores justo antes de
// mostrarlos (listarGrupos) y antes de buscar un código para unirse (unirseGrupo).
// Así un código de ayer nunca funciona, aunque el servidor haya estado apagado a medianoche.
export async function renovarCodigosVencidos(): Promise<void> {
    const vencidos = await pool.query<{ id: number }>(
        'SELECT id FROM grupos WHERE codigo_generado_el < $1::date',
        [hoyLocal()]
    );

    for (const { id } of vencidos.rows) {
        await asignarCodigoNuevo(id, false);
    }
}

export async function listarGrupos(usuarioId: number): Promise<GrupoDelUsuario[]> {
    await renovarCodigosVencidos();

    const result = await pool.query<GrupoDelUsuario>(
        `${SELECT_GRUPO} WHERE ug.usuario_id = $1 ORDER BY g.creado_en, g.id`,
        [usuarioId]
    );

    return result.rows;
}

// El código de acceso lo genera el servidor (no el cliente) y se garantiza que sea único:
// si choca con uno existente se genera otro, y si siguen chocando se alarga (ver codigoGrupo.helper.ts).
// Quien crea el grupo queda como su administrador.
export async function crearGrupo(nombre: string, usuarioId: number): Promise<GrupoDelUsuario> {
    const client = await pool.connect();

    try {
        for (let intento = 0; intento < MAX_INTENTOS_CODIGO; intento++) {
            const codigo = generarCodigoGrupo(largoParaIntento(intento));

            try {
                await client.query('BEGIN');

                const result = await client.query<Pick<Grupo, 'id'>>(
                    `INSERT INTO grupos (nombre, codigo_acceso, codigo_generado_el)
                     VALUES ($1, $2, $3)
                     RETURNING id`,
                    [nombre, codigo, hoyLocal()]
                );

                await client.query(
                    `INSERT INTO usuarios_grupos (usuario_id, grupo_id, rol)
                     VALUES ($1, $2, 'Administrador')`,
                    [usuarioId, result.rows[0].id]
                );

                await client.query('COMMIT');

                return obtenerGrupoDelUsuario(result.rows[0].id, usuarioId);
            } catch (error) {
                await client.query('ROLLBACK');

                // Código repetido: se intenta con otro
                if (esViolacionUnica(error, CONSTRAINT_CODIGO)) continue;

                throw error;
            }
        }

        throw sinCodigoUnico('No se pudo generar un código único para el grupo. Inténtalo nuevamente');
    } finally {
        client.release();
    }
}

export async function unirseGrupo(codigoAcceso: string, usuarioId: number): Promise<GrupoDelUsuario> {
    // Si el código es de un día anterior, aquí se reemplaza y la búsqueda de abajo ya no lo encuentra
    await renovarCodigosVencidos();

    const grupoResult = await pool.query<Pick<Grupo, 'id'>>(
        'SELECT id FROM grupos WHERE codigo_acceso = $1',
        [codigoAcceso]
    );

    const grupo = grupoResult.rows[0];

    if (!grupo) {
        throw new ErrorServicio(404, 'Código de acceso inválido');
    }

    try {
        await pool.query(
            `INSERT INTO usuarios_grupos (usuario_id, grupo_id, rol)
             VALUES ($1, $2, 'Integrante')`,
            [usuarioId, grupo.id]
        );
    } catch (error) {
        if (esViolacionUnica(error)) throw new ErrorServicio(400, 'Ya eres miembro de este grupo');
        if (esViolacionLlaveForanea(error)) throw new ErrorServicio(400, 'El usuario no existe o el grupo no es válido');
        throw error;
    }

    notificarNuevoIntegrante(grupo.id, usuarioId);

    return obtenerGrupoDelUsuario(grupo.id, usuarioId);
}

export async function renombrarGrupo(grupoId: number, nombre: string, actorId: number): Promise<GrupoDelUsuario> {
    const anterior = await pool.query<{ nombre: string }>('SELECT nombre FROM grupos WHERE id = $1', [grupoId]);

    await pool.query(
        'UPDATE grupos SET nombre = $1, actualizado_en = NOW() WHERE id = $2',
        [nombre, grupoId]
    );

    notificarGrupoRenombrado(grupoId, anterior.rows[0].nombre, nombre, actorId);

    return obtenerGrupoDelUsuario(grupoId, actorId);
}

// Se borran en cascada sus integrantes, reuniones y formularios
export async function eliminarGrupo(grupoId: number, actorId: number): Promise<void> {
    // Los correos de los integrantes se leen antes de borrar; después ya no existen
    const para = await correosDelGrupo(grupoId, actorId);
    const result = await pool.query<{ nombre: string }>('DELETE FROM grupos WHERE id = $1 RETURNING nombre', [grupoId]);

    if (result.rows[0]) notificarGrupoEliminado(result.rows[0].nombre, para, actorId);
}

// Saca al usuario del grupo y borra sus confirmaciones de asistencia a las reuniones de ese grupo.
// Nunca saca al administrador. Devuelve false si no había nada que quitar.
async function sacarDelGrupo(grupoId: number, usuarioId: number): Promise<boolean> {
    const result = await pool.query(
        `WITH quitado AS (
             DELETE FROM usuarios_grupos
             WHERE grupo_id = $1 AND usuario_id = $2 AND LOWER(rol) <> 'administrador'
             RETURNING usuario_id
         ), asistencias_borradas AS (
             DELETE FROM asistencias a
             USING reuniones r
             WHERE a.reunion_id = r.id AND r.grupo_id = $1 AND a.usuario_id IN (SELECT usuario_id FROM quitado)
         )
         SELECT usuario_id FROM quitado`,
        [grupoId, usuarioId]
    );

    return (result.rowCount ?? 0) > 0;
}

// El administrador no puede salir: el grupo quedaría sin nadie que lo gestione (debe eliminarlo)
export async function salirDelGrupo(grupoId: number, rolEnGrupo: RolGrupo, usuarioId: number): Promise<void> {
    if (rolEnGrupo.toLowerCase() === 'administrador') {
        throw new ErrorServicio(400, 'Eres el administrador del grupo, no puedes salir. Si ya no se usará, elimina el grupo.');
    }

    await sacarDelGrupo(grupoId, usuarioId);
    notificarIntegranteSalio(grupoId, usuarioId);
}

export async function quitarIntegrante(grupoId: number, usuarioId: number, actorId: number): Promise<GrupoDelUsuario> {
    if (usuarioId === actorId) {
        throw new ErrorServicio(400, 'No puedes quitarte a ti mismo del grupo');
    }

    if (!(await sacarDelGrupo(grupoId, usuarioId))) {
        throw integranteNoExiste();
    }

    notificarIntegranteQuitado(grupoId, usuarioId, actorId);

    return obtenerGrupoDelUsuario(grupoId, actorId);
}

// Regeneración manual del administrador: el código anterior deja de funcionar de inmediato.
// El nuevo código dura hasta el final del día, igual que el automático.
export async function regenerarCodigo(grupoId: number, actorId: number): Promise<GrupoDelUsuario> {
    await asignarCodigoNuevo(grupoId, true);
    return obtenerGrupoDelUsuario(grupoId, actorId);
}

export async function listarIntegrantes(grupoId: number): Promise<Integrante[]> {
    const result = await pool.query<Integrante>(
        `SELECT u.id, u."nombreCompleto" AS nombre, ug.rol
         FROM usuarios_grupos ug
         INNER JOIN users u ON u.id = ug.usuario_id
         WHERE ug.grupo_id = $1
         ORDER BY LOWER(ug.rol) = 'administrador' DESC, u."nombreCompleto"`,
        [grupoId]
    );

    return result.rows;
}

// Nunca cambia el rol del administrador
export async function actualizarRolIntegrante(grupoId: number, usuarioId: number, rol: RolGrupo, actorId: number) {
    const result = await pool.query<{ id: number; rol: RolGrupo }>(
        `UPDATE usuarios_grupos
         SET rol = $1
         WHERE grupo_id = $2 AND usuario_id = $3 AND LOWER(rol) <> 'administrador'
         RETURNING usuario_id AS id, rol`,
        [rol, grupoId, usuarioId]
    );

    if ((result.rowCount ?? 0) === 0) throw integranteNoExiste();

    notificarCambioRol(grupoId, usuarioId, rol, actorId);

    return result.rows[0];
}
