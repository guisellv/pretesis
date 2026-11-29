import { randomInt } from 'crypto';

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ';

export const LARGO_INICIAL_CODIGO = 5;
export const LARGO_MAXIMO_CODIGO = 10;

export function generarCodigoGrupo(largo = LARGO_INICIAL_CODIGO): string {
    return Array.from({ length: largo }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
}

export function largoParaIntento(intento: number): number {
    return Math.min(LARGO_INICIAL_CODIGO + Math.floor(intento / 3), LARGO_MAXIMO_CODIGO);
}
