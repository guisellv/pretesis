import { requireRol } from './rol.middleware';

export const requireAdmin = requireRol(['Administrador'], 'Solo el administrador puede realizar esta acción');
