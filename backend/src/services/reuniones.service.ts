import { pool } from '../config/database';
import { Reunion } from '../entities';
import { ErrorServicio } from '../helpers/errorServicio.helper';
import { esFechaPasada } from '../helpers/fecha.helper';
import { notificarReunionCreada, notificarReunionEliminada, notificarReunionModificada } from '../helpers/notificaciones.helper';
import { ActualizarReunionDatos, CrearReunionDatos } from '../validations';

const COLUMNAS_REUNION = 'id, grupo_id, titulo, descripcion, fecha_inicio, modalidad, plataforma, enlace, direccion';

type ReunionDelUsuario = Reunion & { grupo_nombre: string; rol: string; mi_asistencia: string | null; confirmados: number };

async function buscarChoques(grupoId: number, inicio: string, excluirId: number | null) {
    const result = await pool.query<Pick<Reunion, 'id' | 'titulo' | 'fecha_inicio'>>(
        `SELECT id, titulo, fecha_inicio
         FROM reuniones
         WHERE grupo_id = $1
           AND ($3::int IS NULL OR id <> $3)
           AND fecha_inicio > $2::timestamp - INTERVAL '1 hour'
           AND fecha_inicio < $2::timestamp + INTERVAL '1 hour'
         ORDER BY fecha_inicio`,
        [grupoId, inicio, excluirId]
    );

    return result.rows;
}

async function verificarChoques(grupoId: number, inicio: string, excluirId: number | null): Promise<void> {
    const choques = await buscarChoques(grupoId, inicio, excluirId);

    if (choques.length > 0) {
        throw new ErrorServicio(409, 'El horario choca con otra reunión del grupo', { choques });
    }
}

export async function listarReuniones(grupoId: number): Promise<Reunion[]> {
    const result = await pool.query<Reunion>(
        `SELECT ${COLUMNAS_REUNION}
         FROM reuniones
         WHERE grupo_id = $1
         ORDER BY fecha_inicio`,
        [grupoId]
    );

    return result.rows;
}

export async function listarMisReuniones(usuarioId: number): Promise<ReunionDelUsuario[]> {
    const result = await pool.query<ReunionDelUsuario>(
        `SELECT ${COLUMNAS_REUNION.split(', ').map((columna) => `r.${columna}`).join(', ')},
                g.nombre AS grupo_nombre, ug.rol,
                CASE WHEN LOWER(ug.rol) = 'administrador' THEN 'asistire'
                     ELSE (SELECT a.estado FROM asistencias a
                           WHERE a.reunion_id = r.id AND a.usuario_id = $1)
                END AS mi_asistencia,
                (SELECT COUNT(*)::int FROM usuarios_grupos m
                 LEFT JOIN asistencias a ON a.reunion_id = r.id AND a.usuario_id = m.usuario_id
                 WHERE m.grupo_id = r.grupo_id
                   AND (LOWER(m.rol) = 'administrador' OR a.estado = 'asistire')) AS confirmados
         FROM reuniones r
         INNER JOIN grupos g ON g.id = r.grupo_id
         INNER JOIN usuarios_grupos ug ON ug.grupo_id = r.grupo_id
         WHERE ug.usuario_id = $1
         ORDER BY r.fecha_inicio`,
        [usuarioId]
    );

    return result.rows;
}

export async function crearReunion(grupoId: number, datos: CrearReunionDatos, actorId: number): Promise<Reunion> {
    if (esFechaPasada(datos.fecha_inicio)) {
        throw new ErrorServicio(400, 'No puedes crear una reunión en una fecha u hora que ya pasó');
    }

    if (!datos.confirmar_choque) {
        await verificarChoques(grupoId, datos.fecha_inicio, null);
    }

    const result = await pool.query<Reunion>(
        `INSERT INTO reuniones (grupo_id, titulo, descripcion, fecha_inicio, modalidad, plataforma, enlace, direccion)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING ${COLUMNAS_REUNION}`,
        [
            grupoId, datos.titulo, datos.descripcion, datos.fecha_inicio,
            datos.modalidad, datos.plataforma, datos.enlace, datos.direccion,
        ]
    );

    notificarReunionCreada(result.rows[0], actorId);

    return result.rows[0];
}

function verificarQueNoPaso(fechaInicio: Date, accion: 'modificar' | 'eliminar'): void {
    if (new Date(fechaInicio).getTime() < Date.now()) {
        throw new ErrorServicio(400, `La reunión ya pasó, ya no se puede ${accion}. Solo puedes editar su formulario.`);
    }
}

export async function actualizarReunion(
    reunionId: number,
    grupoId: number,
    datos: ActualizarReunionDatos,
    actorId: number
): Promise<Reunion> {
    const reunion = await pool.query<Reunion & { misma_fecha: boolean }>(
        `SELECT ${COLUMNAS_REUNION}, fecha_inicio = $2::timestamp AS misma_fecha FROM reuniones WHERE id = $1`,
        [reunionId, datos.fecha_inicio]
    );
    const { misma_fecha, ...anterior } = reunion.rows[0];

    verificarQueNoPaso(anterior.fecha_inicio, 'modificar');

    if (!misma_fecha) {
        if (esFechaPasada(datos.fecha_inicio)) {
            throw new ErrorServicio(400, 'No puedes mover la reunión a una fecha u hora que ya pasó');
        }

        if (!datos.confirmar_choque) {
            await verificarChoques(grupoId, datos.fecha_inicio, reunionId);
        }
    }

    const result = await pool.query<Reunion>(
        `UPDATE reuniones
         SET titulo = $1, descripcion = $2, fecha_inicio = $3,
             modalidad = $4, plataforma = $5, enlace = $6, direccion = $7
         WHERE id = $8
         RETURNING ${COLUMNAS_REUNION}`,
        [
            datos.titulo, datos.descripcion, datos.fecha_inicio,
            datos.modalidad, datos.plataforma, datos.enlace, datos.direccion,
            reunionId,
        ]
    );

    if (!misma_fecha) {
        await pool.query('DELETE FROM asistencias WHERE reunion_id = $1', [reunionId]);
    }

    notificarReunionModificada(anterior, result.rows[0], actorId);

    return result.rows[0];
}

export async function eliminarReunion(reunionId: number, actorId: number): Promise<void> {
    const reunion = await pool.query<Pick<Reunion, 'fecha_inicio'>>('SELECT fecha_inicio FROM reuniones WHERE id = $1', [reunionId]);
    if (reunion.rows[0]) verificarQueNoPaso(reunion.rows[0].fecha_inicio, 'eliminar');

    const result = await pool.query<Reunion>(
        `DELETE FROM reuniones WHERE id = $1 RETURNING ${COLUMNAS_REUNION}`,
        [reunionId]
    );

    if (result.rows[0]) notificarReunionEliminada(result.rows[0], actorId);
}
