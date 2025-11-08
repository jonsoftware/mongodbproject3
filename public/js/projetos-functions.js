console.log('🚀 Carregando projetos-functions.js...');

// Variáveis globais
let projetosGlobal = [];
let tarefasGlobal = [];
let projetoEmEdicao = null;

// Carregar projetos quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔄 projetos-functions.js carregado!');
    carregarProjetos();
    
    // Configurar formulário de projeto
    const formProjeto = document.getElementById('form-projeto');
    if (formProjeto) {
        formProjeto.addEventListener('submit', adicionarProjeto);
        console.log('✅ Formulário de projeto configurado');
    } else {
        console.error('❌ Formulário #form-projeto não encontrado');
    }

    // Configurar formulário de tarefa no modal
    const formTarefaProjeto = document.getElementById('form-tarefa-projeto');
    if (formTarefaProjeto) {
        formTarefaProjeto.addEventListener('submit', adicionarTarefaAoProjeto);
        console.log('✅ Formulário de tarefa no projeto configurado');
    }
    
    // Configurar filtros
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filtrarProjetos(this.dataset.filter);
        });
    });
});


// ==========================================
// CARREGAR PROJETOS E TAREFAS
// ==========================================


async function carregarProjetos() {
    try {
        console.log('📡 Buscando projetos da API...');
        const response = await fetch('/api/projetos');
        
        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('📦 Resposta da API:', result);
        
        if (result.success) {
            projetosGlobal = result.data;
            console.log(`✅ ${result.data.length} projetos carregados`);
            
            // Carregar tarefas para cada projeto
            await carregarTodasAsTarefas();
            
            exibirProjetos(result.data);
            atualizarEstatisticas(result.data);
        } else {
            console.error('❌ Erro na resposta da API:', result.error);
            exibirMensagem('Erro ao carregar projetos: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('💥 Erro ao carregar projetos:', error);
        exibirMensagem('Erro ao carregar projetos. Verifique o console.', 'error');
    }
}


async function carregarTodasAsTarefas() {
    try {
        console.log('📋 Buscando todas as tarefas...');
        const response = await fetch('/api/tarefas');
        
        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                tarefasGlobal = result.data;
                console.log(`✅ ${result.data.length} tarefas carregadas`);
            }
        }
    } catch (error) {
        console.error('❌ Erro ao carregar tarefas:', error);
    }
}


async function carregarTarefasDoProjeto(projetoId) {
    try {
        console.log(`🔍 Buscando tarefas do projeto ${projetoId}`);
        const response = await fetch(`/api/projetos/${projetoId}/tarefas`);
        
        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                console.log(`✅ ${result.data.length} tarefas encontradas para o projeto`);
                return result.data;
            }
        }
        return [];
    } catch (error) {
        console.error('❌ Erro ao carregar tarefas do projeto:', error);
        return [];
    }
}


// ==========================================
// EXIBIR PROJETOS COM TAREFAS
// ==========================================


async function exibirProjetos(projetos) {
    const lista = document.getElementById('lista-projetos');
    
    if (!lista) {
        console.error('❌ Elemento #lista-projetos não encontrado');
        return;
    }
    
    lista.innerHTML = '';

    if (!projetos || projetos.length === 0) {
        lista.innerHTML = `
            <div class="message info">
                📝 Nenhum projeto encontrado. 
                <br>Adicione seu primeiro projeto usando o formulário acima!
            </div>
        `;
        return;
    }

    console.log(`🎯 Exibindo ${projetos.length} projetos`);
    
    for (const projeto of projetos) {
        const projetoElement = await criarElementoProjeto(projeto);
        lista.appendChild(projetoElement);
    }
}


async function criarElementoProjeto(projeto) {
    const div = document.createElement('div');
    div.className = `projeto-item prioridade-${projeto.prioridade}`;
    div.dataset.id = projeto._id;
    div.dataset.status = projeto.status;
    div.dataset.prioridade = projeto.prioridade;

    const dataCriacao = new Date(projeto.dataCriacao).toLocaleDateString('pt-BR');
    const dataConclusao = projeto.dataConclusao ? 
        new Date(projeto.dataConclusao).toLocaleDateString('pt-BR') : 'Não concluído';

    // Buscar tarefas do projeto
    const tarefasDoProj = await carregarTarefasDoProjeto(projeto._id);
    const tarefasConcluidas = tarefasDoProj.filter(t => t.concluida).length;

    div.innerHTML = `
        <div class="projeto-header">
            <div class="projeto-titulo-info">
                <h3>${escapeHtml(projeto.titulo)}</h3>
                <p>${projeto.descricao ? escapeHtml(projeto.descricao) : 'Sem descrição'}</p>
            </div>
            <div class="tarefa-contador">${tarefasConcluidas}/${tarefasDoProj.length} ✓</div>
        </div>

        <div class="projeto-meta">
            <strong>Tipo:</strong> ${projeto.tipo} | 
            <strong>Prioridade:</strong> <span style="color: ${getPrioridadeCor(projeto.prioridade)}">${formatarPrioridade(projeto.prioridade)}</span> | 
            <strong>Criado em:</strong> ${dataCriacao} | 
            <strong>Status:</strong> <span class="status-badge status-${projeto.status}">${formatarStatus(projeto.status)}</span>
            ${projeto.dataConclusao ? `| <strong>Concluído em:</strong> ${dataConclusao}` : ''}
        </div>

        <div class="projeto-actions">
            <select onchange="atualizarStatus('${projeto._id}', this.value)" class="status-select">
                <option value="pendente" ${projeto.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                <option value="em_andamento" ${projeto.status === 'em_andamento' ? 'selected' : ''}>Em Andamento</option>
                <option value="concluido" ${projeto.status === 'concluido' ? 'selected' : ''}>Concluído</option>
            </select>
            <button onclick="editarProjeto('${projeto._id}')" class="btn-edit">✏️ Editar</button>
            <button onclick="abrirModalTarefaProjeto('${projeto._id}')" class="btn-add-tarefa">➕ Adicionar Tarefa</button>
            <button onclick="excluirProjeto('${projeto._id}')" class="btn-delete">🗑️ Excluir</button>
            <button onclick="toggleTarefasProjeto('${projeto._id}')" class="btn-toggle-tarefas">👁️ Ver Tarefas</button>
        </div>

        <div class="tarefas-projeto" id="tarefas-${projeto._id}">
            ${tarefasDoProj.length === 0 ? 
                '<div class="tarefas-vazio">📝 Nenhuma tarefa vinculada a este projeto</div>' :
                tarefasDoProj.map(tarefa => criarElementoTarefaMini(tarefa)).join('')
            }
        </div>
    `;

    return div;
}


function criarElementoTarefaMini(tarefa) {
    return `
        <div class="tarefa-item-mini ${tarefa.concluida ? 'concluida' : ''}">
            <span class="tarefa-titulo">${escapeHtml(tarefa.titulo)}</span>
            <span class="tarefa-prioridade tarefa-prioridade-${tarefa.prioridade}">${formatarPrioridade(tarefa.prioridade)}</span>
            <div class="tarefa-actions">
                <button onclick="toggleConcluirTarefa('${tarefa._id}', ${tarefa.concluida})" class="btn-tarefa-concluir btn-tarefa-mini">
                    ${tarefa.concluida ? '↶' : '✓'}
                </button>
                <button onclick="deletarTarefaProjeto('${tarefa._id}')" class="btn-tarefa-deletar btn-tarefa-mini">🗑️</button>
            </div>
        </div>
    `;
}


function getPrioridadeCor(prioridade) {
    const cores = {
        'alta': '#d32f2f',
        'media': '#f57c00',
        'baixa': '#388e3c'
    };
    return cores[prioridade] || '#666';
}


// ==========================================
// FUNÇÕES DE PROJETO
// ==========================================


async function adicionarProjeto(event) {
    event.preventDefault();
    console.log('🎯 Iniciando adição de projeto...');

    const titulo = document.getElementById('titulo').value.trim();
    const descricao = document.getElementById('descricao').value.trim();
    const tipo = document.getElementById('tipo').value;
    const prioridade = document.getElementById('prioridade').value;

    console.log('📝 Dados do formulário:', { titulo, descricao, tipo, prioridade });

    // Validação
    if (!titulo) {
        exibirMensagem('❌ O título é obrigatório!', 'error');
        return;
    }

    try {
        console.log('📡 Enviando dados para API...');
        const response = await fetch('/api/projetos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                titulo, 
                descricao, 
                tipo, 
                prioridade 
            })
        });

        console.log('📨 Resposta recebida, status:', response.status);

        const result = await response.json();
        console.log('📦 Resultado:', result);

        if (response.ok && result.success) {
            console.log('✅ Projeto adicionado com sucesso!');
            document.getElementById('form-projeto').reset();
            exibirMensagem('✅ Projeto adicionado com sucesso!', 'success');
            carregarProjetos();
        } else {
            console.error('❌ Erro na resposta:', result.error);
            exibirMensagem('❌ Erro ao adicionar projeto: ' + (result.error || 'Erro desconhecido'), 'error');
        }
    } catch (error) {
        console.error('💥 Erro ao adicionar projeto:', error);
        exibirMensagem('💥 Erro de conexão ao adicionar projeto', 'error');
    }
}


async function atualizarStatus(id, novoStatus) {
    console.log(`🔄 Atualizando status do projeto ${id} para ${novoStatus}`);
    
    try {
        const response = await fetch(`/api/projetos/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: novoStatus })
        });

        const result = await response.json();
        
        if (response.ok && result.success) {
            console.log('✅ Status atualizado com sucesso');
            exibirMensagem('✅ Status atualizado!', 'success');
            carregarProjetos();
        } else {
            console.error('❌ Erro ao atualizar status:', result.error);
            exibirMensagem('❌ Erro ao atualizar status: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('💥 Erro ao atualizar status:', error);
        exibirMensagem('💥 Erro de conexão ao atualizar status', 'error');
    }
}


async function editarProjeto(id) {
    console.log(`✏️ Editando projeto ${id}`);
    
    try {
        // Buscar dados atuais do projeto
        const response = await fetch(`/api/projetos`);
        const result = await response.json();
        
        if (!response.ok || !result.success) {
            throw new Error('Não foi possível carregar dados do projeto');
        }

        const projeto = result.data.find(p => p._id === id);
        if (!projeto) {
            exibirMensagem('❌ Projeto não encontrado', 'error');
            return;
        }

        const novoTitulo = prompt('Novo título:', projeto.titulo);
        
        if (novoTitulo === null) return; // Usuário cancelou
        
        const novaDescricao = prompt('Nova descrição:', projeto.descricao || '');
        
        if (novoTitulo.trim() === '') {
            exibirMensagem('❌ O título não pode estar vazio!', 'error');
            return;
        }

        const updateResponse = await fetch(`/api/projetos/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                titulo: novoTitulo.trim(), 
                descricao: novaDescricao ? novaDescricao.trim() : '' 
            })
        });

        const updateResult = await updateResponse.json();
        
        if (updateResponse.ok && updateResult.success) {
            console.log('✅ Projeto editado com sucesso');
            exibirMensagem('✅ Projeto editado com sucesso!', 'success');
            carregarProjetos();
        } else {
            console.error('❌ Erro ao editar projeto:', updateResult.error);
            exibirMensagem('❌ Erro ao editar projeto: ' + updateResult.error, 'error');
        }
    } catch (error) {
        console.error('💥 Erro ao editar projeto:', error);
        exibirMensagem('💥 Erro ao editar projeto', 'error');
    }
}


async function excluirProjeto(id) {
    console.log(`🗑️ Solicitando exclusão do projeto ${id}`);
    
    if (!confirm('Tem certeza que deseja excluir este projeto?\nTodas as tarefas vinculadas também serão removidas.\nEsta ação não pode ser desfeita.')) {
        return;
    }

    try {
        const response = await fetch(`/api/projetos/${id}`, {
            method: 'DELETE'
        });

        const result = await response.json();
        
        if (response.ok && result.success) {
            console.log('✅ Projeto excluído com sucesso');
            exibirMensagem('✅ Projeto excluído com sucesso!', 'success');
            carregarProjetos();
        } else {
            console.error('❌ Erro ao excluir projeto:', result.error);
            exibirMensagem('❌ Erro ao excluir projeto: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('💥 Erro ao excluir projeto:', error);
        exibirMensagem('💥 Erro de conexão ao excluir projeto', 'error');
    }
}


// ==========================================
// FUNÇÕES DE TAREFA NO PROJETO
// ==========================================


function toggleTarefasProjeto(projetoId) {
    const container = document.getElementById(`tarefas-${projetoId}`);
    const btn = event.target;
    
    if (container) {
        container.classList.toggle('expandido');
        btn.classList.toggle('ativo');
        console.log(`👁️ Toggle tarefas do projeto ${projetoId}`);
    }
}


function abrirModalTarefaProjeto(projetoId) {
    projetoEmEdicao = projetoId;
    const modal = document.getElementById('modal-adicionar-tarefa-projeto');
    if (modal) {
        modal.style.display = 'flex';
        console.log(`📝 Modal aberto para o projeto ${projetoId}`);
    }
}


function fecharModalTarefaProjeto() {
    const modal = document.getElementById('modal-adicionar-tarefa-projeto');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('form-tarefa-projeto').reset();
        projetoEmEdicao = null;
        console.log('❌ Modal fechado');
    }
}


async function adicionarTarefaAoProjeto(event) {
    event.preventDefault();
    console.log('➕ Adicionando tarefa ao projeto:', projetoEmEdicao);

    const titulo = document.getElementById('tarefa-titulo-modal').value.trim();
    const descricao = document.getElementById('tarefa-descricao-modal').value.trim();
    const prioridade = document.getElementById('tarefa-prioridade-modal').value;

    if (!titulo) {
        exibirMensagem('❌ O título da tarefa é obrigatório!', 'error');
        return;
    }

    try {
        const response = await fetch('/api/tarefas', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                titulo,
                descricao,
                prioridade,
                projetoId: projetoEmEdicao
            })
        });

        const result = await response.json();

        if (response.ok && result.success) {
            console.log('✅ Tarefa adicionada ao projeto com sucesso!');
            exibirMensagem('✅ Tarefa adicionada ao projeto!', 'success');
            fecharModalTarefaProjeto();
            carregarProjetos();
        } else {
            exibirMensagem('❌ Erro: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('❌ Erro:', error);
        exibirMensagem('❌ Erro ao adicionar tarefa', 'error');
    }
}


async function toggleConcluirTarefa(tarefaId, concluidaAtual) {
    try {
        const response = await fetch(`/api/tarefas/${tarefaId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                concluida: !concluidaAtual
            })
        });

        const result = await response.json();

        if (result.success) {
            exibirMensagem(`✅ Tarefa ${!concluidaAtual ? 'concluída' : 'reaberta'}!`, 'success');
            carregarProjetos();
        } else {
            exibirMensagem('Erro: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('❌ Erro:', error);
        exibirMensagem('Erro ao atualizar tarefa', 'error');
    }
}


async function deletarTarefaProjeto(tarefaId) {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return;

    try {
        const response = await fetch(`/api/tarefas/${tarefaId}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (result.success) {
            exibirMensagem('✅ Tarefa excluída com sucesso!', 'success');
            carregarProjetos();
        } else {
            exibirMensagem('Erro: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('❌ Erro:', error);
        exibirMensagem('Erro ao excluir tarefa', 'error');
    }
}


// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================


function formatarStatus(status) {
    const statusMap = {
        'pendente': 'Pendente',
        'em_andamento': 'Em Andamento',
        'concluido': 'Concluído'
    };
    return statusMap[status] || status;
}


function formatarPrioridade(prioridade) {
    const prioridadeMap = {
        'alta': 'Alta',
        'media': 'Média',
        'baixa': 'Baixa'
    };
    return prioridadeMap[prioridade] || prioridade;
}


function filtrarProjetos(filtro) {
    console.log(`🔍 Aplicando filtro: ${filtro}`);
    
    const projetos = document.querySelectorAll('.projeto-item');
    let projetosVisiveis = 0;
    
    projetos.forEach(projeto => {
        let mostrar = true;
        
        switch (filtro) {
            case 'pendente':
                mostrar = projeto.dataset.status === 'pendente';
                break;
            case 'em_andamento':
                mostrar = projeto.dataset.status === 'em_andamento';
                break;
            case 'concluido':
                mostrar = projeto.dataset.status === 'concluido';
                break;
            case 'alta':
                mostrar = projeto.dataset.prioridade === 'alta';
                break;
            case 'media':
                mostrar = projeto.dataset.prioridade === 'media';
                break;
            case 'baixa':
                mostrar = projeto.dataset.prioridade === 'baixa';
                break;
            case 'todas':
                mostrar = true;
                break;
        }
        
        projeto.style.display = mostrar ? 'block' : 'none';
        if (mostrar) projetosVisiveis++;
    });
    
    console.log(`👁️ ${projetosVisiveis} projetos visíveis com filtro "${filtro}"`);
}


function atualizarEstatisticas(projetos) {
    console.log('📊 Atualizando estatísticas...');
    
    const total = projetos.length;
    const concluidos = projetos.filter(p => p.status === 'concluido').length;
    const pendentes = projetos.filter(p => p.status === 'pendente').length;
    const andamento = projetos.filter(p => p.status === 'em_andamento').length;

    console.log(`📈 Estatísticas - Total: ${total}, Concluídos: ${concluidos}, Pendentes: ${pendentes}, Em Andamento: ${andamento}`);

    // Atualizar elementos DOM
    const elementos = {
        'total-projetos': total,
        'projetos-concluidos': concluidos,
        'projetos-pendentes': pendentes,
        'projetos-andamento': andamento
    };

    for (const [id, valor] of Object.entries(elementos)) {
        const elemento = document.getElementById(id);
        if (elemento) {
            elemento.textContent = valor;
        } else {
            console.warn(`⚠️ Elemento #${id} não encontrado para estatísticas`);
        }
    }
}


async function limparConcluidos() {
    console.log('🧹 Solicitando limpeza de projetos concluídos...');
    
    if (!confirm('Tem certeza que deseja excluir TODOS os projetos concluídos?\nEsta ação não pode ser desfeita.')) {
        return;
    }

    try {
        const response = await fetch('/api/projetos');
        const result = await response.json();
        
        if (!response.ok || !result.success) {
            throw new Error('Erro ao carregar projetos');
        }

        const projetosConcluidos = result.data.filter(p => p.status === 'concluido');
        
        console.log(`🗑️ Encontrados ${projetosConcluidos.length} projetos concluídos para exclusão`);
        
        if (projetosConcluidos.length === 0) {
            exibirMensagem('ℹ️ Nenhum projeto concluído para excluir', 'info');
            return;
        }

        let excluidosComSucesso = 0;
        let erros = 0;

        for (const projeto of projetosConcluidos) {
            try {
                const deleteResponse = await fetch(`/api/projetos/${projeto._id}`, { 
                    method: 'DELETE' 
                });
                
                if (deleteResponse.ok) {
                    excluidosComSucesso++;
                } else {
                    erros++;
                }
            } catch (error) {
                erros++;
                console.error(`❌ Erro ao excluir projeto ${projeto._id}:`, error);
            }
        }

        console.log(`✅ ${excluidosComSucesso} projetos excluídos, ${erros} erros`);
        
        if (erros === 0) {
            exibirMensagem(`✅ ${excluidosComSucesso} projetos concluídos removidos com sucesso!`, 'success');
        } else {
            exibirMensagem(`⚠️ ${excluidosComSucesso} projetos removidos, ${erros} erros encontrados`, 'error');
        }
        
        carregarProjetos();
    } catch (error) {
        console.error('💥 Erro ao limpar projetos concluídos:', error);
        exibirMensagem('💥 Erro ao limpar projetos concluídos', 'error');
    }
}


function exibirMensagem(mensagem, tipo = 'info') {
    // Remove mensagens anteriores
    const mensagensAntigas = document.querySelectorAll('.message-toast');
    mensagensAntigas.forEach(msg => msg.remove());

    const mensagemDiv = document.createElement('div');
    mensagemDiv.className = `message-toast message ${tipo}`;
    mensagemDiv.textContent = mensagem;
    mensagemDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1000;
        padding: 15px 20px;
        border-radius: 8px;
        font-weight: 600;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideIn 0.3s ease-out;
        max-width: 400px;
    `;

    document.body.appendChild(mensagemDiv);

    // Remove após 5 segundos
    setTimeout(() => {
        if (mensagemDiv.parentNode) {
            mensagemDiv.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => mensagemDiv.remove(), 300);
        }
    }, 5000);
}


function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}


// Adicionar estilos de animação para mensagens
if (!document.querySelector('#toast-styles')) {
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}


console.log('✅ projetos-functions.js carregado com sucesso!');
