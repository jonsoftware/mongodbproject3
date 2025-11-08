const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  titulo: {
    type: String,
    required: true,
    trim: true
  },
  descricao: {
    type: String,
    default: ''
  },
  tipo: {
    type: String,
    enum: ['Pessoal', 'Profissional', 'Acadêmico', 'Outro'],
    default: 'Pessoal'
  },
  prioridade: {
    type: String,
    enum: ['alta', 'media', 'baixa'],
    default: 'media'
  },
  status: {
    type: String,
    enum: ['pendente', 'em_andamento', 'concluido'],
    default: 'pendente'
  },
  usuarioId: { // ⚠️ VERIFIQUE SE ESTE CAMPO EXISTE!
    type: String,
    required: true
  },
  dataCriacao: {
    type: Date,
    default: Date.now
  },
  dataConclusao: {
    type: Date
  }
});

module.exports = mongoose.model('Project', projectSchema);