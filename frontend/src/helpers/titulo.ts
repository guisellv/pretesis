export function tituloValido(titulo: string): boolean {
    return /\p{L}/u.test(titulo);
}
