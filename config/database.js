const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://jonasananias21_db_user:lfQP4EiuH64KynbV@cluster0.obg4xh5.mongodb.net/tarefas_db?retryWrites=true&w=majority&appName=Cluster0';

const connectDB = async () => {
    try {
        console.log('🔄 Tentando conectar ao MongoDB...');
        
        // Configurações simplificadas e compatíveis
        const options = {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        };
        
        await mongoose.connect(MONGODB_URI, options);
        
        console.log('✅ MongoDB CONECTADO com sucesso!');
        console.log(`📊 Database: ${mongoose.connection.db.databaseName}`);
        
        return true;
    } catch (error) {
        console.error('❌ ERRO ao conectar com MongoDB:', error.message);
        console.log('💡 O aplicativo continuará em modo offline');
        return false;
    }
};

// Event listeners para monitorar a conexão
mongoose.connection.on('connected', () => {
    console.log('🔗 Mongoose conectado ao MongoDB');
});

mongoose.connection.on('error', (err) => {
    console.error('❌ Erro na conexão Mongoose:', err);
});

mongoose.connection.on('disconnected', () => {
    console.log('🔌 Mongoose desconectado do MongoDB');
});


module.exports = connectDB;