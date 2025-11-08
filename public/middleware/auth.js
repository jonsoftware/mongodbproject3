/**
 * MIDDLEWARE DE AUTENTICAÇÃO
 */

const Usuario = require('../models/usuario');

// Middleware para fazer login (usando MongoDB)
const login = async (req, res, next) => {
    try {
        const { username, senha } = req.body;
        
        // Buscar usuário no banco
        const usuario = await Usuario.findOne({ username });
        
        if (!usuario) {
            return res.render('login', { 
                error: 'Usuário não encontrado',
                username: username
            });
        }
        
        // Verificar senha (em produção, use bcrypt!)
        if (usuario.senha !== senha) {
            return res.render('login', { 
                error: 'Senha incorreta',
                username: username
            });
        }
        
        // Criar sessão
        req.session.usuario = {
            id: usuario._id,
            username: usuario.username,
            nome: usuario.nome,
            email: usuario.email
        };
        
        next();
    } catch (error) {
        console.error('Erro no login:', error);
        res.render('login', { 
            error: 'Erro interno do servidor',
            username: req.body.username
        });
    }
};

module.exports = {
    login
};