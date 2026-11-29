import { Migracion } from './tipos';

export const migracion: Migracion = {
    nombre: '009_fechas_grupos_usuarios',
    up: `
        ALTER TABLE grupos
            ADD COLUMN IF NOT EXISTS creado_en TIMESTAMP NOT NULL DEFAULT NOW(),
            ADD COLUMN IF NOT EXISTS actualizado_en TIMESTAMP NOT NULL DEFAULT NOW();

        ALTER TABLE users
            ADD COLUMN IF NOT EXISTS creado_en TIMESTAMP NOT NULL DEFAULT NOW(),
            ADD COLUMN IF NOT EXISTS actualizado_en TIMESTAMP NOT NULL DEFAULT NOW();
    `,
};
