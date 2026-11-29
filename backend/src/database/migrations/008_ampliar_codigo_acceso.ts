import { Migracion } from './tipos';

export const migracion: Migracion = {
    nombre: '008_ampliar_codigo_acceso',
    up: `
        ALTER TABLE grupos ALTER COLUMN codigo_acceso TYPE VARCHAR(10);
        ALTER TABLE usuarios_grupos ALTER COLUMN rol SET DEFAULT 'Integrante';
    `,
};
