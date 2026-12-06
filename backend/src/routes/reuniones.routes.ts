import { Router } from 'express';
import {
    listarReuniones,
    listarMisReuniones,
    crearReunion,
    actualizarReunion,
    eliminarReunion,
} from '../controllers/reuniones.controller';
import { obtenerFormulario, guardarFormulario } from '../controllers/formularios.controller';
import { confirmarAsistencia, obtenerAsistencia } from '../controllers/asistencias.controller';
import { requireAdmin, requireAuth, requireEditorFormulario, requireMiembro, validar } from '../middleware';
import {
    actualizarReunionSchema,
    confirmarAsistenciaSchema,
    crearReunionSchema,
    guardarFormularioSchema,
    listarReunionesQuerySchema,
    reunionParamsSchema,
} from '../validations';

const router = Router();

router.use(requireAuth);

router.get('/', validar({ query: listarReunionesQuerySchema }), requireMiembro, listarReuniones);

router.get('/mias', listarMisReuniones);
router.post('/', validar({ body: crearReunionSchema }), requireAdmin, crearReunion);
router.put('/:id', validar({ params: reunionParamsSchema, body: actualizarReunionSchema }), requireAdmin, actualizarReunion);
router.delete('/:id', validar({ params: reunionParamsSchema }), requireAdmin, eliminarReunion);

router.get('/:id/formulario', validar({ params: reunionParamsSchema }), requireMiembro, obtenerFormulario);
router.put(
    '/:id/formulario',
    validar({ params: reunionParamsSchema, body: guardarFormularioSchema }),
    requireEditorFormulario,
    guardarFormulario
);

router.get('/:id/asistencia', validar({ params: reunionParamsSchema }), requireMiembro, obtenerAsistencia);
router.put(
    '/:id/asistencia',
    validar({ params: reunionParamsSchema, body: confirmarAsistenciaSchema }),
    requireMiembro,
    confirmarAsistencia
);

export default router;
