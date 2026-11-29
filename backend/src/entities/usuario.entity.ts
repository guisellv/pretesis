export const ROLES_SISTEMA = ['usuario', 'admin'] as const;

export type RolSistema = (typeof ROLES_SISTEMA)[number];

export interface Usuario {
    id: number;
    nombreCompleto: string;
    email: string;
    clave: string;
    rut: string | null;
    rol: RolSistema;
    creado_en: Date;
    actualizado_en: Date;
}

export type UsuarioPublico = Pick<Usuario, 'id'> & { nombre: string };
