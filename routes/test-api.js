const express = require('express');
const router = express.Router();
const Usuario = require('../models/usuario');
const Tarefa = require('../models/tarefas');
const Project = require('../models/projeto');
const mongoose = require('mongoose');


// Sistema em memória para quando MongoDB não estiver disponível
let tarefasMemoria = [];
let projetosMemoria = [];
let nextTarefaId = 1;
let nextProjetoId = 1;


// ==========================================
// MIDDLEWARE DE AUTENTICAÇÃO
// ==========================================


const requireAuth = (req, res, next) => {
    if (!req.session.usuario) {
        return res.status(401).json({
            success: false,
            error: 'Usuário não autenticado'
        });
    }
    next();
};


// ==========================================
// ROTAS DE USUÁRIOS
// ==========================================


// Rota de cadastro
router.post('/cadastro', async (req, res) => {
    try {
        const { nome, email, telefone, endereco, dataNascimento, username, senha } = req.body;
        
        console.log('📝 Tentando cadastrar usuário:', username);
        
        // Verificar se usuário já existe
        const usuarioExistente = await Usuario.findOne({ 
            $or: [{ email }, { username }] 
        });
        
        if (usuarioExistente) {
            console.log('❌ Usuário já existe:', username);
            return res.status(400).json({
                success: false,
                error: 'Email ou username já cadastrado'
            });
        }
        
        // Criar novo usuário
        const novoUsuario = new Usuario({
            nome,
            email,
            telefone: telefone || '',
            endereco: endereco || '',
            dataNascimento: dataNascimento || null,
            username,
            senha
        });
        
        await novoUsuario.save();
        console.log('✅ Usuário cadastrado no MongoDB:', username);
        
        res.json({
            success: true,
            message: 'Cadastro realizado com sucesso!',
            usuario: {
                id: novoUsuario._id,
                username: novoUsuario.username,
                nome: novoUsuario.nome
            }
        });
        
    } catch (error) {
        console.error('❌ Erro no cadastro:', error);
        res.status(500).json({
            success: false,
            error: 'Erro interno do servidor'
        });
    }
});


// Rota de login
router.post('/login', async (req, res) => {
    try {
        const { username, senha } = req.body;
        
        console.log('🔐 Tentando login:', username);
        
        // Buscar usuário no banco
        const usuario = await Usuario.findOne({ username });
        
        if (!usuario) {
            console.log('❌ Usuário não encontrado:', username);
            return res.status(401).json({
                success: false,
                error: 'Usuário não encontrado'
            });
        }
        
        // Verificar senha
        if (usuario.senha !== senha) {
            console.log('❌ Senha incorreta para:', username);
            return res.status(401).json({
                success: false,
                error: 'Senha incorreta'
            });
        }
        
        // Criar sessão
        req.session.usuario = {
            id: usuario._id,
            username: usuario.username,
            nome: usuario.nome,
            email: usuario.email
        };
        
        console.log('✅ Login bem-sucedido:', username);
        
        res.json({
            success: true,
            message: 'Login realizado com sucesso!',
            usuario: req.session.usuario
        });
        
    } catch (error) {
        console.error('❌ Erro no login:', error);
        res.status(500).json({
            success: false,
            error: 'Erro interno do servidor'
        });
    }
});


// Rota de logout
router.post('/logout', (req, res) => {
    console.log('🚪 Fazendo logout');
    req.session.destroy((err) => {
        if (err) {
            console.error('Erro ao fazer logout:', err);
            return res.status(500).json({
                success: false,
                error: 'Erro ao fazer logout'
            });
        }
        res.json({
            success: true,
            message: 'Logout realizado com sucesso!'
        });
    });
});


// ==========================================
// ROTAS DE PROJETOS
// ==========================================


// Listar todos os projetos do usuário
router.get('/projetos', requireAuth, async (req, res) => {
    try {
        console.log('📡 [API] Buscando projetos para usuário:', req.session.usuario.id);
        
        let projetos = [];
        
        // Tenta buscar do MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                projetos = await Project.find({ usuarioId: req.session.usuario.id.toString() })
                                      .sort({ dataCriacao: -1 });
                console.log(`✅ [MongoDB] ${projetos.length} projetos encontrados para o usuário`);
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


// Criar novo projeto
router.post('/projetos', requireAuth, async (req, res) => {
    try {
        console.log('🎯 [API] Criando novo projeto...');
        console.log('📝 Dados recebidos:', req.body);
        console.log('👤 Usuário:', req.session.usuario.id);
        
        const { titulo, descricao, tipo, prioridade } = req.body;
        
        // Validação
        if (!titulo || !titulo.trim()) {
            return res.status(400).json({
                success: false,
                error: 'Título é obrigatório'
            });
        }
        
        const projetoData = {
            titulo: titulo.trim(),
            descricao: descricao ? descricao.trim() : '',
            tipo: tipo || 'Pessoal',
            prioridade: prioridade || 'media',
            status: 'pendente',
            usuarioId: req.session.usuario.id.toString(),
            dataCriacao: new Date()
        };
        
        console.log('📦 Dados do projeto:', projetoData);
        
        let projetoSalvo;
        
        // Tenta salvar no MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                console.log('💾 Salvando no MongoDB...');
                const novoProjeto = new Project(projetoData);
                projetoSalvo = await novoProjeto.save();
                console.log('✅ Projeto salvo no MongoDB:', projetoSalvo._id);
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, salva em memória
            console.log('🔄 MongoDB falhou, salvando em memória...');
            projetoData._id = `proj_${nextProjetoId++}`;
            projetosMemoria.push(projetoData);
            projetoSalvo = projetoData;
            console.log('✅ Projeto salvo em memória com ID:', projetoSalvo._id);
        }
        
        res.status(201).json({
            success: true,
            message: 'Projeto criado com sucesso!',
            projeto: projetoSalvo
        });
        
    } catch (error) {
        console.error('💥 Erro ao criar projeto:', error);
        res.status(500).json({
            success: false,
            error: 'Erro interno ao criar projeto: ' + error.message
        });
    }
});


// Atualizar projeto
router.put('/projetos/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { titulo, descricao, tipo, prioridade, status } = req.body;

        console.log(`✏️ [API] Atualizando projeto ${id}`, req.body);

        // Tenta atualizar no MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                const projeto = await Project.findOne({ 
                    _id: id, 
                    usuarioId: req.session.usuario.id 
                });
                
                if (!projeto) {
                    return res.status(404).json({
                        success: false,
                        error: 'Projeto não encontrado'
                    });
                }

                // Atualiza apenas os campos fornecidos
                if (titulo !== undefined) projeto.titulo = titulo.trim();
                if (descricao !== undefined) projeto.descricao = descricao.trim();
                if (tipo !== undefined) projeto.tipo = tipo;
                if (prioridade !== undefined) projeto.prioridade = prioridade;
                if (status !== undefined) {
                    projeto.status = status;
                    if (status === 'concluido' && !projeto.dataConclusao) {
                        projeto.dataConclusao = new Date();
                    }
                }

                await projeto.save();
                
                console.log('✅ Projeto atualizado no MongoDB');
                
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

            // Atualiza campos
            if (titulo !== undefined) projetosMemoria[projetoIndex].titulo = titulo.trim();
            if (descricao !== undefined) projetosMemoria[projetoIndex].descricao = descricao.trim();
            if (tipo !== undefined) projetosMemoria[projetoIndex].tipo = tipo;
            if (prioridade !== undefined) projetosMemoria[projetoIndex].prioridade = prioridade;
            if (status !== undefined) {
                projetosMemoria[projetoIndex].status = status;
                if (status === 'concluido' && !projetosMemoria[projetoIndex].dataConclusao) {
                    projetosMemoria[projetoIndex].dataConclusao = new Date();
                }
            }

            console.log('✅ Projeto atualizado em memória');
            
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


// Excluir projeto
router.delete('/projetos/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        console.log(`🗑️ [API] Excluindo projeto ${id}`);

        // Tenta excluir no MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                const projeto = await Project.findOneAndDelete({ 
                    _id: id, 
                    usuarioId: req.session.usuario.id 
                });
                
                if (!projeto) {
                    return res.status(404).json({
                        success: false,
                        error: 'Projeto não encontrado'
                    });
                }
                
                // Também deleta todas as tarefas vinculadas a este projeto
                try {
                    await Tarefa.deleteMany({ projetoId: id.toString() });
                    console.log('🗑️ Tarefas vinculadas removidas');
                } catch (tarefaError) {
                    console.warn('⚠️ Erro ao remover tarefas vinculadas:', tarefaError);
                }
                
                console.log('✅ Projeto excluído do MongoDB:', projeto.titulo);
                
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
            
            // Remove tarefas vinculadas em memória também
            tarefasMemoria = tarefasMemoria.filter(t => t.projetoId !== id);
            
            console.log('✅ Projeto excluído da memória:', projetoExcluido.titulo);
            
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


// 🆕 Listar tarefas de um projeto específico
router.get('/projetos/:projetoId/tarefas', requireAuth, async (req, res) => {
    try {
        const { projetoId } = req.params;
        console.log(`🔍 [API] Buscando tarefas do projeto ${projetoId}`);
        
        let tarefas = [];
        
        // Tenta buscar do MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                tarefas = await Tarefa.find({ 
                    projetoId: projetoId,
                    usuarioId: req.session.usuario.id.toString()
                }).sort({ dataCriacao: -1 });
                
                console.log(`📋 [MongoDB] ${tarefas.length} tarefas encontradas do projeto`);
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, usa memória
            console.log('🔄 Usando tarefas em memória');
            tarefas = tarefasMemoria.filter(t => 
                t.projetoId === projetoId && t.usuarioId === req.session.usuario.id
            );
            console.log(`📋 [Memória] ${tarefas.length} tarefas encontradas`);
        }
        
        res.json({
            success: true,
            data: tarefas
        });
    } catch (error) {
        console.error('❌ Erro ao buscar tarefas do projeto:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao buscar tarefas do projeto'
        });
    }
});


// ==========================================
// ROTAS DE TAREFAS
// ==========================================


// Listar todas as tarefas do usuário
router.get('/tarefas', requireAuth, async (req, res) => {
    try {
        console.log('🔍 [DEBUG] Buscando tarefas para usuário:', req.session.usuario);
        
        let tarefas = [];
        
        // Tenta buscar do MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                tarefas = await Tarefa.find({ usuarioId: req.session.usuario.id.toString() })
                                    .sort({ dataCriacao: -1 });
                console.log(`📋 [MongoDB] ${tarefas.length} tarefas encontradas`);
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, usa memória
            console.log('🔄 Usando tarefas em memória');
            tarefas = tarefasMemoria.filter(t => t.usuarioId === req.session.usuario.id);
            console.log(`📋 [Memória] ${tarefas.length} tarefas encontradas`);
        }
        
        res.json({
            success: true,
            data: tarefas
        });
        
    } catch (error) {
        console.error('❌ Erro ao buscar tarefas:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao buscar tarefas'
        });
    }
});


// 🆕 Criar nova tarefa COM SUPORTE A projetoId
router.post('/tarefas', requireAuth, async (req, res) => {
    try {
        console.log('🎯 INICIANDO CRIAÇÃO DE TAREFA');
        console.log('🔍 [DEBUG] Body completo:', req.body);
        
        const { titulo, descricao, prioridade, projetoId } = req.body;
        
        console.log('📝 Dados recebidos:', { titulo, descricao, prioridade, projetoId });
        
        if (!titulo) {
            console.log('❌ Título não fornecido');
            return res.status(400).json({
                success: false,
                error: 'Título é obrigatório'
            });
        }
        
        const tarefaData = {
            titulo,
            descricao: descricao || '',
            prioridade: prioridade || 'media',
            usuarioId: req.session.usuario.id.toString(),
            projetoId: projetoId || null,
            dataCriacao: new Date(),
            dataAtualizacao: new Date(),
            concluida: false
        };
        
        console.log('📦 Dados da tarefa preparados:', tarefaData);
        
        let tarefaSalva;
        
        // Tenta salvar no MongoDB primeiro
        try {
            console.log('🔄 Tentando salvar no MongoDB...');
            
            if (mongoose.connection.readyState === 1) {
                console.log('✅ MongoDB conectado, criando tarefa...');
                const novaTarefa = new Tarefa(tarefaData);
                
                tarefaSalva = await novaTarefa.save();
                console.log('✅ TAREFA SALVA NO MONGODB COM SUCESSO!');
            } else {
                console.log('❌ MongoDB não conectado, lançando erro...');
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, salva em memória
            console.log('🔄 MongoDB falhou, salvando em memória...');
            tarefaData._id = `mem_${nextTarefaId++}`;
            tarefasMemoria.push(tarefaData);
            tarefaSalva = tarefaData;
            console.log('✅ Tarefa salva em memória com ID:', tarefaSalva._id);
        }
        
        console.log('📨 Enviando resposta para o cliente...');
        res.json({
            success: true,
            message: 'Tarefa criada com sucesso!',
            tarefa: tarefaSalva
        });
        
    } catch (error) {
        console.error('💥 ERRO CRÍTICO AO CRIAR TAREFA:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao criar tarefa: ' + error.message
        });
    }
});


// 🆕 Atualizar tarefa COM SUPORTE A projetoId
router.put('/tarefas/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { titulo, descricao, prioridade, concluida, projetoId } = req.body;
        
        // Tenta atualizar no MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                const tarefa = await Tarefa.findOne({ 
                    _id: id, 
                    usuarioId: req.session.usuario.id 
                });
                
                if (!tarefa) {
                    return res.status(404).json({
                        success: false,
                        error: 'Tarefa não encontrada'
                    });
                }
                
                if (titulo !== undefined) tarefa.titulo = titulo;
                if (descricao !== undefined) tarefa.descricao = descricao;
                if (prioridade !== undefined) tarefa.prioridade = prioridade;
                if (concluida !== undefined) tarefa.concluida = concluida;
                if (projetoId !== undefined) tarefa.projetoId = projetoId || null;
                
                tarefa.dataAtualizacao = new Date();
                await tarefa.save();
                
                console.log('✅ Tarefa atualizada:', tarefa.titulo);
                
                return res.json({
                    success: true,
                    message: 'Tarefa atualizada com sucesso!',
                    tarefa: tarefa
                });
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, atualiza em memória
            const tarefaIndex = tarefasMemoria.findIndex(t => 
                t._id === id && t.usuarioId === req.session.usuario.id
            );
            
            if (tarefaIndex === -1) {
                return res.status(404).json({
                    success: false,
                    error: 'Tarefa não encontrada'
                });
            }
            
            if (titulo !== undefined) tarefasMemoria[tarefaIndex].titulo = titulo;
            if (descricao !== undefined) tarefasMemoria[tarefaIndex].descricao = descricao;
            if (prioridade !== undefined) tarefasMemoria[tarefaIndex].prioridade = prioridade;
            if (concluida !== undefined) tarefasMemoria[tarefaIndex].concluida = concluida;
            if (projetoId !== undefined) tarefasMemoria[tarefaIndex].projetoId = projetoId || null;
            
            tarefasMemoria[tarefaIndex].dataAtualizacao = new Date();
            
            console.log('✅ Tarefa atualizada em memória:', tarefasMemoria[tarefaIndex].titulo);
            
            return res.json({
                success: true,
                message: 'Tarefa atualizada com sucesso!',
                tarefa: tarefasMemoria[tarefaIndex]
            });
        }
        
    } catch (error) {
        console.error('❌ Erro ao atualizar tarefa:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao atualizar tarefa'
        });
    }
});


// Excluir tarefa
router.delete('/tarefas/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Tenta excluir no MongoDB primeiro
        try {
            if (mongoose.connection.readyState === 1) {
                const tarefa = await Tarefa.findOneAndDelete({ 
                    _id: id, 
                    usuarioId: req.session.usuario.id 
                });
                
                if (!tarefa) {
                    return res.status(404).json({
                        success: false,
                        error: 'Tarefa não encontrada'
                    });
                }
                
                console.log('🗑️ Tarefa excluída do MongoDB:', tarefa.titulo);
                
                return res.json({
                    success: true,
                    message: 'Tarefa excluída com sucesso!'
                });
            } else {
                throw new Error('MongoDB não conectado');
            }
        } catch (mongoError) {
            // Se MongoDB falhar, exclui em memória
            const tarefaIndex = tarefasMemoria.findIndex(t => 
                t._id === id && t.usuarioId === req.session.usuario.id
            );
            
            if (tarefaIndex === -1) {
                return res.status(404).json({
                    success: false,
                    error: 'Tarefa não encontrada'
                });
            }
            
            const tarefaExcluida = tarefasMemoria.splice(tarefaIndex, 1)[0];
            
            console.log('🗑️ Tarefa excluída da memória:', tarefaExcluida.titulo);
            
            return res.json({
                success: true,
                message: 'Tarefa excluída com sucesso!'
            });
        }
        
    } catch (error) {
        console.error('❌ Erro ao excluir tarefa:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao excluir tarefa'
        });
    }
});


// ==========================================
// ROTAS GERAIS
// ==========================================


// Rota de status da API
router.get('/status', (req, res) => {
    res.json({
        status: 'online',
        message: 'API funcionando corretamente',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});


// Rota para obter dados do usuário atual
router.get('/usuario', (req, res) => {
    if (req.session && req.session.usuario) {
        res.json({
            success: true,
            usuario: req.session.usuario
        });
    } else {
        res.status(401).json({
            success: false,
            error: 'Usuário não autenticado'
        });
    }
});


module.exports = router;
