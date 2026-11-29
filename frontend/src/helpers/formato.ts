import axios from 'axios';
import { format } from 'date-fns/format';
import { es } from 'date-fns/locale';

export function fechaCorta(fecha: string): string {
    return format(new Date(fecha), 'dd/MM/yyyy');
}

export function fechaHora(fecha: string): string {
    return format(new Date(fecha), "dd/MM/yyyy; HH:mm 'hrs.'");
}

export function fechaLarga(fecha: string): string {
    return format(new Date(fecha), "d 'de' MMMM yyyy, HH:mm", { locale: es });
}

export function mensajeError(error: unknown, porDefecto: string): string {
    const mensaje = axios.isAxiosError(error) ? error.response?.data?.error : null;
    return typeof mensaje === 'string' && mensaje ? mensaje : porDefecto;
}

export function esRolAdministrador(rol: string | undefined): boolean {
    return rol?.toLowerCase() === 'administrador';
}

export function normalizar(texto: string | null | undefined): string {
    return (texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function coincideBusqueda(busqueda: string, ...campos: (string | null | undefined)[]): boolean {
    const termino = normalizar(busqueda);
    return !termino || campos.some((campo) => normalizar(campo).includes(termino));
}
