import { Migracion } from './tipos';

export const migracion: Migracion = {
    nombre: '012_codigo_diario_grupos',
    up: `
        ALTER TABLE grupos
            ADD COLUMN IF NOT EXISTS codigo_generado_el DATE NOT NULL DEFAULT CURRENT_DATE;
    `,
};
