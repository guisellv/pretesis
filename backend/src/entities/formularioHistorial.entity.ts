export type AccionHistorial = 'creó' | 'modificó';

export interface FormularioHistorial {
    id: number;
    reunion_id: number;
    usuario_id: number | null;
    accion: AccionHistorial;
    contenido: string;
    fecha: Date;
}
