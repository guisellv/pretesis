import { pool } from '../config/database';
import { EstadoAsistencia, RolGrupo } from '../entities';
import { ErrorServicio } from '../helpers/errorServicio.helper';

type IntegranteAsistencia = { id: number; nombre: string; rol: RolGrupo; estado: EstadoAsistencia | null };

// Solo el administrador del grupo crea reuniones, así que él es quien las organiza:
// se cuenta siempre como que asistirá y no tiene que confirmar.
export const ESTADO_ASISTENCIA_SQL = `CASE WHEN LOWER(ug.rol) = 'administrador' THEN 'asistire' ELSE a.estado END`;

// Todos los integrantes del grupo con su respuesta (null = todavía no responde)
export async function asistenciaDeReunion(reunionId: number, grupoId: number): Promise<IntegranteAsistencia[]> {
    const result = await pool.query<IntegranteAsistencia>(
        `SELECT u.id, u."nombreCompleto" AS nombre, ug.rol, ${ESTADO_ASISTENCIA_SQL} AS estado
         FROM usuarios_grupos ug
         INNER JOIN users u ON u.id = ug.usuario_id
         LEFT JOIN asistencias a ON a.reunion_id = $1 AND a.usuario_id = ug.usuario_id
         WHERE ug.grupo_id = $2
         ORDER BY CASE ${ESTADO_ASISTENCIA_SQL} WHEN 'asistire' THEN 0 WHEN 'no_asistire' THEN 1 ELSE 2 END,
                  LOWER(ug.rol) = 'administrador' DESC, u."nombreCompleto"`,
        [reunionId, grupoId]
    );

    return result.rows;
}

// Guarda (o cambia) la respuesta del usuario y devuelve la asistencia actualizada
export async function confirmarAsistencia(
    reunionId: number,
    grupoId: number,
    rolEnGrupo: RolGrupo,
    usuarioId: number,
    estado: EstadoAsistencia
): Promise<IntegranteAsistencia[]> {
    if (rolEnGrupo.toLowerCase() === 'administrador') {
        throw new ErrorServicio(400, 'Organizas esta reunión, tu asistencia ya está confirmada');
    }

    const reunion = await pool.query<{ fecha_inicio: Date }>('SELECT fecha_inicio FROM reuniones WHERE id = $1', [reunionId]);

    // fecha_inicio se guarda en hora local; pg la convierte a Date con la misma zona horaria del servidor
    if (new Date(reunion.rows[0].fecha_inicio).getTime() < Date.now()) {
        throw new ErrorServicio(400, 'La reunión ya comenzó, ya no se puede cambiar la asistencia');
    }

    await pool.query(
        `INSERT INTO asistencias (reunion_id, usuario_id, estado, actualizado_en)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (reunion_id, usuario_id)
         DO UPDATE SET estado = EXCLUDED.estado, actualizado_en = NOW()`,
        [reunionId, usuarioId, estado]
    );

    return asistenciaDeReunion(reunionId, grupoId);
}
