export function tituloValido(titulo: unknown): titulo is string {
    return typeof titulo === 'string' && /\p{L}/u.test(titulo);
}
