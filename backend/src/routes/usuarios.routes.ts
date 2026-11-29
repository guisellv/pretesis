import { Router } from 'express';
import {
    actualizarUsuario,
    crearUsuario,
    eliminarUsuario,
    listarUsuarios,
    obtenerUsuarioActual,
    verUsuario,
} from '../controllers/usuarios.controller';
import { requireAdminSistema, requireAuth, validar } from '../middleware';
import { actualizarUsuarioSchema, crearUsuarioSchema, usuarioParamsSchema } from '../validations';

const router = Router();

router.use(requireAuth);

router.get('/yo', obtenerUsuarioActual);

router.use(requireAdminSistema);

router.get('/', listarUsuarios);
router.get('/:id', validar({ params: usuarioParamsSchema }), verUsuario);
router.post('/', validar({ body: crearUsuarioSchema }), crearUsuario);
router.put('/:id', validar({ params: usuarioParamsSchema, body: actualizarUsuarioSchema }), actualizarUsuario);
router.delete('/:id', validar({ params: usuarioParamsSchema }), eliminarUsuario);

export default router;
