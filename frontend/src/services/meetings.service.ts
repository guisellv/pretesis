import api from './api';

export type Reunion = {
    id: number;
    grupo_id: number;
    titulo: string;
    descripcion: string;
    fecha_inicio: string;
    modalidad: Modalidad;
    plataforma: string | null;
    enlace: string | null;
    direccion: string | null;
};

export type Modalidad = 'online' | 'presencial';

export type ReunionConGrupo = Reunion & {
    grupo_nombre: string;
    rol: string;
    mi_asistencia: EstadoAsistencia | null;
    confirmados: number;
};

export type ChoqueReunion = Pick<Reunion, 'id' | 'titulo' | 'fecha_inicio'>;

type OpcionesGuardado = {
    confirmarChoque?: boolean;
};

type ReunionesResponse = { reuniones: Reunion[] };
type ReunionResponse = { reunion: Reunion };

export async function listarReuniones(grupoId: number, usuarioId: number) {
    const { data } = await api.get<ReunionesResponse>('/reuniones', {
        params: { grupo_id: grupoId, usuario_id: usuarioId },
    });
    return data.reuniones;
}

export async function listarMisReuniones() {
    const { data } = await api.get<{ reuniones: ReunionConGrupo[] }>('/reuniones/mias');
    return data.reuniones;
}

export async function crearReunion(
    reunion: Omit<Reunion, 'id'>,
    usuarioId: number,
    { confirmarChoque = false }: OpcionesGuardado = {}
) {
    const { data } = await api.post<ReunionResponse>('/reuniones', {
        ...reunion,
        usuario_id: usuarioId,
        confirmar_choque: confirmarChoque,
    });
    return data.reunion;
}

export async function actualizarReunion(
    reunion: Reunion,
    usuarioId: number,
    { confirmarChoque = false }: OpcionesGuardado = {}
) {
    const { data } = await api.put<ReunionResponse>(`/reuniones/${reunion.id}`, {
        ...reunion,
        usuario_id: usuarioId,
        confirmar_choque: confirmarChoque,
    });
    return data.reunion;
}

export type FormularioActa = {
    reunion_id: number;
    contenido: string;
    actualizado_en: string;
};

export type CambioFormulario = {
    id: number;
    accion: 'creó' | 'modificó';
    fecha: string;
    usuario_id: number | null;
    usuario_nombre: string;
    contenido: string;
};

type FormularioActaResponse = {
    formulario: FormularioActa | null;
    historial: CambioFormulario[];
};

export async function obtenerFormularioActa(reunionId: number) {
    const { data } = await api.get<FormularioActaResponse>(`/reuniones/${reunionId}/formulario`);
    return data;
}

export async function guardarFormularioActa(reunionId: number, contenido: string) {
    const { data } = await api.put<FormularioActaResponse>(`/reuniones/${reunionId}/formulario`, {
        contenido,
    });
    return data;
}

export async function eliminarReunion(id: number, usuarioId: number) {
    await api.delete(`/reuniones/${id}`, { params: { usuario_id: usuarioId } });
}
export type EstadoAsistencia = 'asistire' | 'no_asistire';

export type AsistenciaIntegrante = {
    id: number;
    nombre: string;
    rol: string;
    estado: EstadoAsistencia | null;
};

type AsistenciaResponse = { integrantes: AsistenciaIntegrante[] };

export async function obtenerAsistencia(reunionId: number) {
    const { data } = await api.get<AsistenciaResponse>(`/reuniones/${reunionId}/asistencia`);
    return data.integrantes;
}

export async function confirmarAsistencia(reunionId: number, estado: EstadoAsistencia) {
    const { data } = await api.put<AsistenciaResponse>(`/reuniones/${reunionId}/asistencia`, { estado });
    return data.integrantes;
}
