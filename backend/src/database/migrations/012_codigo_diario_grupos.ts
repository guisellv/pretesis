import { Migracion } from './tipos';

// El código de acceso de cada grupo cambia todos los días (ver renovarCodigosVencidos en services/grupos.service.ts).
// codigo_generado_el guarda el día en que se generó el código actual.
export const migracion: Migracion = {
    nombre: '012_codigo_diario_grupos',
    up: `
        ALTER TABLE grupos
            ADD COLUMN IF NOT EXISTS codigo_generado_el DATE NOT NULL DEFAULT CURRENT_DATE;
    `,
};
