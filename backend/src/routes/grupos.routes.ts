import { Router } from 'express';
import {
    listarGrupos,
    crearGrupo,
    unirseGrupo,
    listarIntegrantes,
    actualizarRolIntegrante,
    actualizarGrupo,
    eliminarGrupo,
    salirDelGrupo,
    quitarIntegrante,
    regenerarCodigo
} from '../controllers/grupos.controller';
import { requireAdmin, requireAuth, requireMiembro, validar } from '../middleware';
import {
    actualizarGrupoSchema,
    actualizarRolSchema,
    crearGrupoSchema,
    grupoParamsSchema,
    integranteParamsSchema,
    unirseGrupoSchema
} from '../validations';

const router = Router();

router.use(requireAuth);

router.get('/', listarGrupos);
router.post('/', validar({ body: crearGrupoSchema }), crearGrupo);
router.post('/unirse', validar({ body: unirseGrupoSchema }), unirseGrupo);

router.put(
    '/:grupoId',
    validar({ params: grupoParamsSchema, body: actualizarGrupoSchema }),
    requireAdmin,
    actualizarGrupo
);
router.delete('/:grupoId', validar({ params: grupoParamsSchema }), requireAdmin, eliminarGrupo);
router.post('/:grupoId/codigo', validar({ params: grupoParamsSchema }), requireAdmin, regenerarCodigo);
router.post('/:grupoId/salir', validar({ params: grupoParamsSchema }), requireMiembro, salirDelGrupo);

router.get(
    '/:grupoId/integrantes',
    validar({ params: grupoParamsSchema }),
    requireMiembro,
    listarIntegrantes
);
router.put(
    '/:grupoId/integrantes/:usuarioId/rol',
    validar({ params: integranteParamsSchema, body: actualizarRolSchema }),
    requireAdmin,
    actualizarRolIntegrante
);

router.delete(
    '/:grupoId/integrantes/:usuarioId',
    validar({ params: integranteParamsSchema }),
    requireAdmin,
    quitarIntegrante
);

export default router;
