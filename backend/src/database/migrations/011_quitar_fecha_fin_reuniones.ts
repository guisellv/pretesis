import { Migracion } from './tipos';

export const migracion: Migracion = {
    nombre: '011_quitar_fecha_fin_reuniones',
    up: `
        ALTER TABLE reuniones
            DROP CONSTRAINT IF EXISTS reuniones_fechas_validas,
            DROP COLUMN IF EXISTS fecha_fin;
    `,
};
