/**
 * ROTAS DE PÁGINAS - VERSÃO CORRIGIDA
 */

const express = require('express');
const router = express.Router();
const Usuario = require('../models/usuario');
const Project = require('../models/projeto'); // CORRETO: projeto.js

// ==========================================
// SISTEMA DE USUÁRIOS EM MEMÓRIA
// ==========================================

let usuariosCadastrados = [];
let usuarioLogado = null;

// ==========================================
// FUNÇÃO DE AUTENTICAÇÃO
// ==========================================

function checkAuth(req, res, next) {
    console.log('🔐 [AUTH] Verificando autenticação...');
    
    if (req.session && req.session.usuario) {
        console.log('✅ [AUTH] Usuário autenticado via sessão:', req.session.usuario.username);
        return next();
    }
    if (usuarioLogado) {
        console.log('✅ [AUTH] Usuário autenticado via memória:', usuarioLogado.username);
        return next();
    }
    
    console.log('❌ [AUTH] Usuário NÃO autenticado, redirecionando para login');
    res.redirect('/login');
}

// ==========================================
// ROTAS PÚBLICAS
// ==========================================

router.get('/', (req, res) => {
    console.log('🏠 Acessando página inicial...');
    const pageData = {
        title: 'Aplicativo Híbrido - Aula 1',
        description: 'Bem-vindo ao nosso aplicativo híbrido de gerenciamento de tarefas!',
        currentTime: new Date().toLocaleString('pt-BR'),
        version: '1.0.0'
    };
    res.render('index', pageData);
});

router.get('/sobre', (req, res) => {
    console.log('ℹ️ Acessando página sobre...');
    const pageData = {
        title: 'Sobre o Projeto',
        description: 'Informações sobre o aplicativo híbrido',
        features: [
            'Interface moderna e responsiva',
            'Funciona sem banco de dados',
            'API REST completa',
            'Sistema de rotas organizado'
        ]
    };
    res.render('sobre', pageData);
});

router.get('/contato', (req, res) => {
    console.log('📞 Acessando página de contato...');
    const pageData = {
        title: 'Contato',
        description: 'Entre em contato conosco',
        contactInfo: {
            email: 'professor@exemplo.com',
            telefone: '(21) 99999-9999',
            endereco: 'Universidade de Vassouras'
        }
    };
    res.render('contato', pageData);
});

// ==========================================
// ROTAS DE AUTENTICAÇÃO
// ==========================================

router.get('/cadastro', (req, res) => {
    if (usuarioLogado || (req.session && req.session.usuario)) {
        return res.redirect('/tarefas');
    }
    console.log('📝 Acessando página de cadastro...');
    res.render('cadastro', {
        title: 'Criar Conta',
        description: 'Preencha seus dados para criar uma conta',
        error: null,
        formData: {}
    });
});

router.post('/cadastro', async (req, res) => {
    try {
        console.log('📝 Processando cadastro...');
        const { nome, email, telefone, endereco, dataNascimento, username, senha } = req.body;
        
        if (!nome || !email || !username || !senha) {
            return res.render('cadastro', {
                title: 'Criar Conta',
                description: 'Preencha seus dados para criar uma conta',
                error: 'Preencha todos os campos obrigatórios!',
                formData: req.body
            });
        }
        
        const usuarioExistenteMemoria = usuariosCadastrados.find(u => u.username === username);
        if (usuarioExistenteMemoria) {
            return res.render('cadastro', {
                title: 'Criar Conta',
                description: 'Preencha seus dados para criar uma conta',
                error: 'Nome de usuário já está em uso!',
                formData: req.body
            });
        }
        
        let usuarioMongoDB = null;
        try {
            const usuarioExistenteMongo = await Usuario.findOne({ 
                $or: [{ email }, { username }] 
            });
            
            if (usuarioExistenteMongo) {
                return res.render('cadastro', {
                    title: 'Criar Conta',
                    description: 'Preencha seus dados para criar uma conta',
                    error: 'Email ou username já cadastrado no sistema!',
                    formData: req.body
                });
            }
            
            usuarioMongoDB = new Usuario({
                nome, email, telefone: telefone || '', endereco: endereco || '',
                dataNascimento: dataNascimento || null, username, senha
            });
            
            await usuarioMongoDB.save();
            console.log('✅ Usuário salvo no MongoDB');
            
        } catch (mongoError) {
            console.log('⚠️ MongoDB não disponível:', mongoError.message);
        }
        
        const novoUsuarioMemoria = {
            id: usuariosCadastrados.length + 1,
            nome, email, telefone: telefone || '', endereco: endereco || '',
            dataNascimento: dataNascimento || '', username, senha,
            dataCadastro: new Date(),
            mongoId: usuarioMongoDB ? usuarioMongoDB._id : null
        };
        
        usuariosCadastrados.push(novoUsuarioMemoria);
        console.log('✅ Usuário cadastrado:', username);
        
        res.redirect('/login?success=1&username=' + encodeURIComponent(username));
        
    } catch (error) {
        console.error('❌ Erro no cadastro:', error);
        res.render('cadastro', {
            title: 'Criar Conta',
            description: 'Preencha seus dados para criar uma conta',
            error: 'Erro interno do servidor',
            formData: req.body
        });
    }
});

router.get('/login', (req, res) => {
    if (usuarioLogado || (req.session && req.session.usuario)) {
        return res.redirect('/tarefas');
    }
    console.log('🔐 Acessando página de login...');
    res.render('login', {
        title: 'Sign In',
        description: 'Acesso ao sistema',
        error: req.query.error ? 'Credenciais inválidas!' : null,
        success: req.query.success ? 'Cadastro realizado! Faça login com suas credenciais.' : null,
        username: req.query.username || ''
    });
});

router.post('/login', async (req, res) => {
    try {
        console.log('🔐 Processando login...');
        const { username, password } = req.body;
        
        let usuarioAutenticado = null;
        
        try {
            const usuarioMongo = await Usuario.findOne({ username });
            if (usuarioMongo && usuarioMongo.senha === password) {
                usuarioAutenticado = usuarioMongo;
                req.session.usuario = {
                    id: usuarioMongo._id.toString(),
                    username: usuarioMongo.username,
                    nome: usuarioMongo.nome,
                    email: usuarioMongo.email
                };
            }
        } catch (mongoError) {
            console.log('⚠️ MongoDB não disponível para login');
        }
        
        if (!usuarioAutenticado) {
            usuarioAutenticado = usuariosCadastrados.find(u => u.username === username && u.senha === password);
            if (usuarioAutenticado) {
                usuarioLogado = usuarioAutenticado;
                req.session.usuario = {
                    id: usuarioAutenticado.id.toString(),
                    username: usuarioAutenticado.username,
                    nome: usuarioAutenticado.nome,
                    email: usuarioAutenticado.email
                };
            }
        }
        
        if (usuarioAutenticado) {
            console.log('✅ LOGIN BEM-SUCEDIDO:', usuarioAutenticado.nome);
            res.redirect('/tarefas');
        } else {
            console.log('❌ TENTATIVA DE LOGIN FALHOU:', username);
            res.redirect('/login?error=1');
        }
        
    } catch (error) {
        console.error('❌ Erro no login:', error);
        res.redirect('/login?error=1');
    }
});

router.get('/logout', (req, res) => {
    if (usuarioLogado) {
        console.log('🚪 LOGOUT (memória):', usuarioLogado.nome);
        usuarioLogado = null;
    }
    if (req.session && req.session.usuario) {
        console.log('🚪 LOGOUT (sessão):', req.session.usuario.nome);
        req.session.destroy((err) => {
            if (err) {
                console.error('Erro ao destruir sessão:', err);
            }
        });
    }
    res.redirect('/');
});

// ==========================================
// ROTAS PROTEGIDAS
// ==========================================

router.get('/tarefas', checkAuth, (req, res) => {
    console.log('📋 Acessando página de tarefas...');
    
    let usuarioAtual = req.session?.usuario || usuarioLogado;
    
    res.render('tarefas', {
        title: 'Gerenciador de Tarefas',
        description: 'Gerencie suas tarefas de forma eficiente',
        usuario: usuarioAtual
    });
});

// ROTA DE PROJETOS CORRIGIDA
router.get('/projetos', checkAuth, async (req, res) => {
    try {
        console.log('📂 Acessando página de projetos...');
        
        let usuarioAtual = req.session?.usuario || usuarioLogado;
        let projetos = [];
        
        try {
            projetos = await Project.find({ usuarioId: usuarioAtual.id.toString() })
                                  .sort({ dataCriacao: -1 });
            console.log(`📋 ${projetos.length} projetos encontrados`);
        } catch (mongoError) {
            console.log('⚠️ MongoDB não disponível para projetos');
            projetos = [];
        }
        
        res.render('projetos', { 
            title: 'Gerenciador de Projetos',
            description: 'Gerencie seus projetos de forma eficiente',
            projetos: projetos,
            usuario: usuarioAtual
        });
    } catch (error) {
        console.error('❌ Erro ao carregar projetos:', error);
        let usuarioAtual = req.session?.usuario || usuarioLogado;
        
        res.render('projetos', {
            title: 'Gerenciador de Projetos',
            description: 'Gerencie seus projetos de forma eficiente',
            projetos: [],
            usuario: usuarioAtual
        });
    }
});

router.get('/dashboard', checkAuth, (req, res) => {
    console.log('📊 Acessando dashboard...');
    
    let usuarioAtual = req.session?.usuario || usuarioLogado;
    
    res.render('dashboard', {
        title: 'Dashboard - Estatísticas',
        description: 'Visualize as estatísticas das suas tarefas',
        usuario: usuarioAtual,
        totalUsuarios: usuariosCadastrados.length
    });
});

// ==========================================
// ROTA 404
// ==========================================

router.get('*', (req, res) => {
    console.log(`❌ Página não encontrada: ${req.originalUrl}`);
    res.status(404).render('404', {
        title: 'Página não encontrada',
        description: 'A página que você procura não existe',
        requestedUrl: req.originalUrl
    });
});

module.exports = router;