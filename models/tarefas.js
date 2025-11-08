const mongoose = require('mongoose');

const tarefaSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true
    },
    descricao: {
        type: String,
        trim: true,
        default: ''
    },
    prioridade: {
        type: String,
        enum: ['alta', 'media', 'baixa'],
        default: 'media'
    },
    concluida: {
        type: Boolean,
        default: false
    },
    usuarioId: {
        type: String,  // Mude para String em vez de ObjectId
        required: true
    },
    dataCriacao: {
        type: Date,
        default: Date.now
    },
    dataAtualizacao: {
        type: Date,
        default: Date.now
    },
    dataConclusao: {
        type: Date
    },
    projetoId: {
        type: String,
        default: null
    }
    
});

// Atualiza dataAtualizacao antes de salvar
tarefaSchema.pre('save', function(next) {
    this.dataAtualizacao = Date.now();
    
    if (this.concluida && !this.dataConclusao) {
        this.dataConclusao = new Date();
    }
    
    if (!this.concluida && this.dataConclusao) {
        this.dataConclusao = null;
    }
    
    next();
});


module.exports = mongoose.model('Tarefa', tarefaSchema);