import express from 'express';
import {
  lerTorneios,
  lerTorneioPorId,
  addTorneio,
  inscreverEquipe,
  attTorneio,
  delTorneio,
  lerClassificacao
} from '../controllers/tournamentController.js';

const router = express.Router();

router.get('/', lerTorneios);
router.get('/:id', lerTorneioPorId);
router.get('/:id/classificacao', lerClassificacao);
router.post('/', addTorneio);
router.post('/:id/inscrever', inscreverEquipe);
router.put('/:id', attTorneio);
router.delete('/:id', delTorneio);

export default router;