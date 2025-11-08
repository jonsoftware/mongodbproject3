const express = require('express');
const router = express.Router();
const Projeto = require('../models/projeto');
const mongoose = require('mongoose');

// Sistema em memória para fallback
let projetosMemoria = [];
let nextProjetoId = 1;

// GET /api/projetos - Listar projetos do usuário
router.get('/projetos', async (req, res) => {
    try {
        console.log('🔍 [PROJETOS] Buscando projetos para usuário:', req.session.usuario);
        
        if (!req.session.usuario) {
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }
        
        let projetos = [];
        
        // Tenta buscar do MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                projetos = await Projeto.find({ usuarioId: req.session.usuario.id.toString() })
                                      .sort({ dataCriacao: -1 });
                console.log(`📋 [MongoDB] ${projetos.length} projetos encontrados`);
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, usa memória
            console.log('🔄 Usando projetos em memória');
            projetos = projetosMemoria.filter(p => p.usuarioId === req.session.usuario.id);
            console.log(`📋 [Memória] ${projetos.length} projetos encontrados`);
        }
        
        res.json({
            success: true,
            data: projetos
        });
        
    } catch (error) {
        console.error('❌ Erro ao buscar projetos:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao buscar projetos'
        });
    }
});

// POST /api/projetos - Criar novo projeto
router.post('/projetos', async (req, res) => {
    try {
        console.log('🎯🎯🎯 INICIANDO CRIAÇÃO DE PROJETO 🎯🎯🎯');
        console.log('🔍 [DEBUG] Rota POST /api/projetos chamada');
        console.log('🔍 [DEBUG] Body completo:', req.body);
        console.log('🔍 [DEBUG] Sessão usuário:', req.session.usuario);
        
        if (!req.session.usuario) {
            console.log('❌❌❌ USUÁRIO NÃO AUTENTICADO NA SESSÃO');
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }
        
        const { nome, descricao, dataInicio, dataFim, status } = req.body;
        
        console.log('📝 Dados recebidos:', { nome, descricao, dataInicio, dataFim, status });
        
        if (!nome) {
            console.log('❌ Nome não fornecido');
            return res.status(400).json({
                success: false,
                error: 'Nome é obrigatório'
            });
        }
        
        const projetoData = {
            nome,
            descricao: descricao || '',
            dataInicio: dataInicio ? new Date(dataInicio) : new Date(),
            dataFim: dataFim ? new Date(dataFim) : null,
            status: status || 'ativo',
            usuarioId: req.session.usuario.id.toString(),
            dataCriacao: new Date(),
            dataAtualizacao: new Date(),
            tarefas: []
        };
        
        console.log('📦 Dados do projeto preparados:', projetoData);
        
        let projetoSalvo;
        
        // Tenta salvar no MongoDB primeiro
        try {
            console.log('🔄 Tentando salvar no MongoDB...');
            console.log('📊 Estado da conexão MongoDB:', mongoose.connection.readyState);
            
            if (mongoose.connection.readyState === 1) {
                console.log('✅ MongoDB conectado, criando projeto...');
                const novoProjeto = new Projeto(projetoData);
                console.log('📝 Projeto Mongoose criado:', novoProjeto);
                
                projetoSalvo = await novoProjeto.save();
                console.log('✅✅✅ PROJETO SALVO NO MONGODB COM SUCESSO!');
                console.log('📋 ID do projeto:', projetoSalvo._id);
                console.log('📊 Dados salvos:', projetoSalvo);
            } else {
                console.log('❌ MongoDB não conectado, lançando erro...');
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, salva em memória
            console.log('🔄 MongoDB falhou, salvando em memória...');
            console.log('❌ Erro MongoDB:', mongoError.message);
            projetoData._id = `mem_${nextProjetoId++}`;
            projetosMemoria.push(projetoData);
            projetoSalvo = projetoData;
            console.log('✅ Projeto salvo em memória com ID:', projetoSalvo._id);
        }
        
        console.log('📨 Enviando resposta para o cliente...');
        res.json({
            success: true,
            message: 'Projeto criado com sucesso!',
            projeto: projetoSalvo
        });
        
    } catch (error) {
        console.error('💥💥💥 ERRO CRÍTICO AO CRIAR PROJETO:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao criar projeto: ' + error.message
        });
    }
});

// PUT /api/projetos/:id - Atualizar projeto
router.put('/projetos/:id', async (req, res) => {
    try {
        if (!req.session.usuario) {
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }
        
        const { id } = req.params;
        const { nome, descricao, dataInicio, dataFim, status, tarefas } = req.body;
        
        // Tenta atualizar no MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                const projeto = await Projeto.findOne({ 
                    _id: id, 
                    usuarioId: req.session.usuario.id 
                });
                
                if (!projeto) {
                    return res.status(404).json({
                        success: false,
                        error: 'Projeto não encontrado'
                    });
                }
                
                if (nome !== undefined) projeto.nome = nome;
                if (descricao !== undefined) projeto.descricao = descricao;
                if (dataInicio !== undefined) projeto.dataInicio = new Date(dataInicio);
                if (dataFim !== undefined) projeto.dataFim = dataFim ? new Date(dataFim) : null;
                if (status !== undefined) projeto.status = status;
                if (tarefas !== undefined) projeto.tarefas = tarefas;
                
                await projeto.save();
                
                console.log('✅ Projeto atualizado:', projeto.nome);
                
                return res.json({
                    success: true,
                    message: 'Projeto atualizado com sucesso!',
                    projeto: projeto
                });
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, atualiza em memória
            const projetoIndex = projetosMemoria.findIndex(p => 
                p._id === id && p.usuarioId === req.session.usuario.id
            );
            
            if (projetoIndex === -1) {
                return res.status(404).json({
                    success: false,
                    error: 'Projeto não encontrado'
                });
            }
            
            if (nome !== undefined) projetosMemoria[projetoIndex].nome = nome;
            if (descricao !== undefined) projetosMemoria[projetoIndex].descricao = descricao;
            if (dataInicio !== undefined) projetosMemoria[projetoIndex].dataInicio = new Date(dataInicio);
            if (dataFim !== undefined) projetosMemoria[projetoIndex].dataFim = dataFim ? new Date(dataFim) : null;
            if (status !== undefined) projetosMemoria[projetoIndex].status = status;
            if (tarefas !== undefined) projetosMemoria[projetoIndex].tarefas = tarefas;
            
            projetosMemoria[projetoIndex].dataAtualizacao = new Date();
            
            console.log('✅ Projeto atualizado em memória:', projetosMemoria[projetoIndex].nome);
            
            return res.json({
                success: true,
                message: 'Projeto atualizado com sucesso!',
                projeto: projetosMemoria[projetoIndex]
            });
        }
        
    } catch (error) {
        console.error('❌ Erro ao atualizar projeto:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao atualizar projeto'
        });
    }
});

// DELETE /api/projetos/:id - Excluir projeto
router.delete('/projetos/:id', async (req, res) => {
    try {
        if (!req.session.usuario) {
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }
        
        const { id } = req.params;
        
        // Tenta excluir no MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                const projeto = await Projeto.findOneAndDelete({ 
                    _id: id, 
                    usuarioId: req.session.usuario.id 
                });
                
                if (!projeto) {
                    return res.status(404).json({
                        success: false,
                        error: 'Projeto não encontrado'
                    });
                }
                
                console.log('🗑️ Projeto excluído do MongoDB:', projeto.nome);
                
                return res.json({
                    success: true,
                    message: 'Projeto excluído com sucesso!'
                });
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, exclui em memória
            const projetoIndex = projetosMemoria.findIndex(p => 
                p._id === id && p.usuarioId === req.session.usuario.id
            );
            
            if (projetoIndex === -1) {
                return res.status(404).json({
                    success: false,
                    error: 'Projeto não encontrado'
                });
            }
            
            const projetoExcluido = projetosMemoria.splice(projetoIndex, 1)[0];
            
            console.log('🗑️ Projeto excluído da memória:', projetoExcluido.nome);
            
            return res.json({
                success: true,
                message: 'Projeto excluído com sucesso!'
            });
        }
        
    } catch (error) {
        console.error('❌ Erro ao excluir projeto:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao excluir projeto'
        });
    }
});

module.exports = router;