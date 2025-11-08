const mongoose = require('mongoose');

const usuarioSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    telefone: {
        type: String,
        trim: true
    },
    endereco: {
        type: String,
        trim: true
    },
    dataNascimento: {
        type: Date
    },
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    senha: {
        type: String,
        required: true
    },
    dataCriacao: {
        type: Date,
        default: Date.now
    },
    dataAtualizacao: {
        type: Date,
        default: Date.now
    }
});

// Atualiza dataAtualizacao antes de salvar
usuarioSchema.pre('save', function(next) {
    this.dataAtualizacao = Date.now();
    next();
});

module.exports = mongoose.model('Usuario', usuarioSchema);