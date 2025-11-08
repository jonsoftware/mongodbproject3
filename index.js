/**
 * 🚀 APLICATIVO HÍBRIDO - ARQUIVO PRINCIPAL CORRIGIDO
 */

// ============================================================================
// 📦 IMPORTAÇÕES DE MÓDULOS
// ============================================================================

const express = require('express');
const session = require('express-session');
const path = require('path');
const connectDB = require('./config/database');

// ============================================================================
// ⚙️ CONFIGURAÇÕES E CONSTANTES
// ============================================================================

const PORT = process.env.PORT || 3000;
const app = express();

// ============================================================================
// 🎨 CONFIGURAÇÃO DO TEMPLATE ENGINE
// ============================================================================

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Variáveis globais para templates
app.locals.appName = 'Aplicativo Híbrido';
app.locals.appVersion = '1.0.0';

// ============================================================================
// 🔧 MIDDLEWARE DE CONFIGURAÇÃO
// ============================================================================

// Middleware para parsing de JSON
app.use(express.json({ limit: '10mb' }));

// Middleware para parsing de dados de formulário
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware para arquivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Session middleware
app.use(session({
    secret: process.env.SESSION_SECRET || 'seu_segredo_aqui',
    resave: true,
    saveUninitialized: true,
    cookie: { 
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// Middleware para passar dados do usuário para todas as views
app.use((req, res, next) => {
    res.locals.usuario = req.session.usuario || null;
    next();
});

// ============================================================================
// 📊 MIDDLEWARE DE LOGGING
// ============================================================================

app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`🌐 [${timestamp}] ${req.method} ${req.originalUrl}`);
    next();
});

// ============================================================================
// 🛣️ CONFIGURAÇÃO DAS ROTAS (ORDEM CORRETA)
// ============================================================================

// Importação das rotas
const pagesRoutes = require('./routes/pages');
const apiRoutes = require('./routes/api');
const projetoRoutes = require('./routes/api');

// ✅ ORDEM CORRETA: API primeiro, depois Pages
app.use('/api', apiRoutes);
app.use('/api', projetoRoutes);
app.use('/', pagesRoutes);

// ============================================================================
// 🚨 MIDDLEWARE DE TRATAMENTO DE ERROS
// ============================================================================

app.use('*', (req, res) => {
    console.log(`❌ ROTA NÃO ENCONTRADA: ${req.method} ${req.originalUrl}`);
    
    if (req.originalUrl.startsWith('/api')) {
        return res.status(404).json({
            error: 'Rota não encontrada',
            message: `A rota ${req.method} ${req.originalUrl} não existe`,
            timestamp: new Date().toISOString()
        });
    }
    
    res.status(404).render('404', {
        title: 'Página Não Encontrada',
        description: 'A página que você está procurando não existe.'
    });
});

app.use((error, req, res, next) => {
    console.error('💥 ERRO INTERNO:', error);
    
    if (req.originalUrl.startsWith('/api')) {
        return res.status(500).json({
            error: 'Erro interno do servidor',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
    
    res.status(500).render('error', {
        title: 'Erro Interno',
        description: 'Ocorreu um erro interno no servidor.'
    });
});

// ============================================================================
// 🚀 INICIALIZAÇÃO DO SERVIDOR
// ============================================================================

const startServer = async () => {
    try {
        console.log('🔄 Iniciando servidor...');
        
        console.log('🔌 Conectando ao MongoDB...');
        if (typeof connectDB === 'function') {
            await connectDB();
            console.log('🎉 MongoDB CONECTADO com sucesso!');
        } else {
            console.log('⚠️ MONGODB NÃO CONECTADO - Modo offline ativado');
        }
        
        const server = app.listen(PORT, () => {
            console.log('\n╔══════════════════════════════════════════════════════════════╗');
            console.log('║                    🚀 APLICATIVO HÍBRIDO 🚀                  ║');
            console.log('╚══════════════════════════════════════════════════════════════╝');
            console.log('\n📊 INFORMAÇÕES DO SISTEMA:');
            console.log('═'.repeat(50));
            console.log('🌐 Servidor:'.padEnd(20), `http://localhost:${PORT}`);
            console.log('📱 API Status:'.padEnd(20), `http://localhost:${PORT}/api/status`);
            console.log('🏠 Página Inicial:'.padEnd(20), `http://localhost:${PORT}`);
            console.log('📝 Cadastro:'.padEnd(20), `http://localhost:${PORT}/cadastro`);
            console.log('🔐 Login:'.padEnd(20), `http://localhost:${PORT}/login`);
            console.log('📋 Tarefas:'.padEnd(20), `http://localhost:${PORT}/tarefas`);
            console.log('🚀 Projetos:'.padEnd(20), `http://localhost:${PORT}/projetos`);
            console.log('═'.repeat(50));
            console.log('🚀 Servidor iniciado com sucesso!');
        });

        process.on('SIGTERM', () => {
            console.log('\n🛑 Encerrando servidor...');
            server.close(() => {
                console.log('✅ Servidor encerrado!');
                process.exit(0);
            });
        });

        process.on('SIGINT', () => {
            console.log('\n🛑 Encerrando servidor...');
            server.close(() => {
                console.log('✅ Servidor encerrado!');
                process.exit(0);
            });
        });

    } catch (error) {
        console.error('\n❌ ERRO CRÍTICO:', error.message);
        process.exit(1);
    }
};

startServer();