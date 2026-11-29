import { pool } from '../config/database';
import { FormularioHistorial, FormularioReunion } from '../entities';
import { notificarActaGuardada } from '../helpers/notificaciones.helper';

type EntradaHistorial = FormularioHistorial & { usuario_nombre: string };
type FormularioConHistorial = { formulario: FormularioReunion | null; historial: EntradaHistorial[] };

async function listarHistorial(reunionId: number): Promise<EntradaHistorial[]> {
    const result = await pool.query<EntradaHistorial>(
        `SELECT h.id, h.accion, h.fecha, h.usuario_id, h.contenido,
                COALESCE(u."nombreCompleto", 'Usuario eliminado') AS usuario_nombre
         FROM formularios_historial h
         LEFT JOIN users u ON u.id = h.usuario_id
         WHERE h.reunion_id = $1
         ORDER BY h.fecha DESC, h.id DESC`,
        [reunionId]
    );

    return result.rows;
}

async function buscarFormulario(reunionId: number): Promise<FormularioReunion | null> {
    const result = await pool.query<FormularioReunion>(
        `SELECT reunion_id, contenido, actualizado_en
         FROM formularios_reunion
         WHERE reunion_id = $1`,
        [reunionId]
    );

    return result.rows[0] ?? null;
}

export async function obtenerFormulario(reunionId: number): Promise<FormularioConHistorial> {
    return {
        formulario: await buscarFormulario(reunionId),
        historial: await listarHistorial(reunionId),
    };
}

// El formulario y su registro en el historial se guardan juntos (transacción) o ninguno.
// Si el contenido no cambió, no se guarda ni se registra en el historial.
export async function guardarFormulario(reunionId: number, usuarioId: number, contenido: string): Promise<FormularioConHistorial> {
    const client = await pool.connect();
    let existia: boolean;

    try {
        await client.query('BEGIN');

        const anterior = await client.query<{ contenido: string }>(
            'SELECT contenido FROM formularios_reunion WHERE reunion_id = $1 FOR UPDATE',
            [reunionId]
        );
        existia = (anterior.rowCount ?? 0) > 0;

        if (existia && anterior.rows[0].contenido === contenido) {
            await client.query('ROLLBACK');
            return obtenerFormulario(reunionId);
        }

        await client.query(
            `INSERT INTO formularios_reunion (reunion_id, contenido, actualizado_en)
             VALUES ($1, $2, NOW())
             ON CONFLICT (reunion_id)
             DO UPDATE SET contenido = EXCLUDED.contenido, actualizado_en = NOW()`,
            [reunionId, contenido]
        );

        await client.query(
            `INSERT INTO formularios_historial (reunion_id, usuario_id, accion, contenido)
             VALUES ($1, $2, $3, $4)`,
            [reunionId, usuarioId, existia ? 'modificó' : 'creó', contenido]
        );

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
    } finally {
        client.release();
    }

    notificarActaGuardada(reunionId, !existia, usuarioId);

    return obtenerFormulario(reunionId);
}
