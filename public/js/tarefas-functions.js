console.log('✅✅✅ JavaScript das tarefas CARREGADO! ✅✅✅');

class GerenciadorTarefas {
    constructor() {
        this.tarefas = [];
        this.mensagemTimeout = null;
        console.log('🎯 Gerenciador de Tarefas inicializado');
        this.init();
    }

    async init() {
        await this.carregarTarefas();
        this.configurarFormulario();
    }

    mostrarMensagem(mensagem, tipo = 'sucesso') {
        // Remove mensagem anterior se existir
        const mensagemAnterior = document.querySelector('.mensagem-flutuante');
        if (mensagemAnterior) {
            mensagemAnterior.remove();
        }

        // Cria nova mensagem
        const mensagemDiv = document.createElement('div');
        mensagemDiv.className = 'mensagem-flutuante';
        mensagemDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${tipo === 'sucesso' ? '#28a745' : '#dc3545'};
            color: white;
            padding: 12px 20px;
            border-radius: 6px;
            font-weight: 500;
            box-shadow: 0 4px 8px rgba(0,0,0,0.2);
            z-index: 1000;
            max-width: 300px;
        `;
        mensagemDiv.innerHTML = `<span>${tipo === 'sucesso' ? '✅' : '❌'} ${mensagem}</span>`;

        document.body.appendChild(mensagemDiv);

        // Remove após 3 segundos
        if (this.mensagemTimeout) {
            clearTimeout(this.mensagemTimeout);
        }
        this.mensagemTimeout = setTimeout(() => {
            if (mensagemDiv.parentNode) {
                mensagemDiv.remove();
            }
        }, 3000);
    }

    async carregarTarefas() {
        try {
            console.log('📋 Carregando tarefas da API...');
            const container = document.getElementById('lista-tarefas');
            if (container) {
                container.innerHTML = '<div style="text-align: center; padding: 20px; color: #666;">⏳ Carregando tarefas...</div>';
            }
            
            const response = await fetch('/api/tarefas');
            const result = await response.json();
            
            console.log('📊 Resposta da API de tarefas:', result);
            
            if (result.success) {
                this.tarefas = result.data;
                console.log(`✅ ${this.tarefas.length} tarefas carregadas`);
                this.mostrarTarefas();
                this.atualizarEstatisticas();
            } else {
                console.error('❌ Erro API:', result.error);
                this.mostrarMensagem('Erro ao carregar tarefas: ' + result.error, 'erro');
            }
        } catch (error) {
            console.error('❌ Erro ao carregar tarefas:', error);
            this.mostrarMensagem('Erro ao carregar tarefas', 'erro');
        }
    }

    configurarFormulario() {
        const form = document.getElementById('form-tarefa');
        if (form) {
            console.log('✅ Formulário de tarefas encontrado, configurando...');
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.criarTarefa();
            });
        } else {
            console.error('❌ Formulário de tarefas não encontrado!');
        }
    }

    async criarTarefa() {
        const titulo = document.getElementById('titulo').value;
        const descricao = document.getElementById('descricao').value;
        const prioridade = document.getElementById('prioridade').value;

        if (!titulo || titulo.trim() === '') {
            this.mostrarMensagem('Título é obrigatório!', 'erro');
            return;
        }

        console.log('➕ Criando tarefa:', { titulo, descricao, prioridade });

        try {
            const response = await fetch('/api/tarefas', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    titulo: titulo.trim(),
                    descricao: descricao.trim(),
                    prioridade: prioridade
                })
            });

            const result = await response.json();
            console.log('📨 Resposta do servidor:', result);

            if (result.success) {
                this.mostrarMensagem('Tarefa criada com sucesso!');
                document.getElementById('form-tarefa').reset();
                await this.carregarTarefas();
            } else {
                this.mostrarMensagem('Erro: ' + result.error, 'erro');
            }
        } catch (error) {
            console.error('❌ Erro:', error);
            this.mostrarMensagem('Erro ao criar tarefa', 'erro');
        }
    }

    mostrarTarefas() {
        const container = document.getElementById('lista-tarefas');
        if (!container) {
            console.error('❌ Container de tarefas não encontrado!');
            return;
        }

        if (this.tarefas.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #666;">
                    <p>📝 Nenhuma tarefa cadastrada</p>
                    <p><small>Use o formulário acima para criar sua primeira tarefa!</small></p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.tarefas.map(tarefa => `
            <div class="tarefa-item ${tarefa.concluida ? 'concluida' : ''}" 
                 style="border: 1px solid #ddd; padding: 20px; margin: 15px 0; border-radius: 12px; background: white; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <div style="flex: 1;">
                        <h4 style="margin: 0 0 8px 0; color: #333; ${tarefa.concluida ? 'text-decoration: line-through; color: #666;' : ''}">
                            ${tarefa.titulo}
                        </h4>
                        ${tarefa.descricao ? `<p style="margin: 0 0 8px 0; color: #666; ${tarefa.concluida ? 'text-decoration: line-through;' : ''}">${tarefa.descricao}</p>` : ''}
                        <div style="display: flex; gap: 10px; font-size: 12px; color: #888;">
                            <span>Prioridade: <strong style="color: ${this.getCorPrioridade(tarefa.prioridade)}">${tarefa.prioridade}</strong></span>
                            <span>Criada: ${new Date(tarefa.dataCriacao).toLocaleDateString('pt-BR')}</span>
                            ${tarefa.concluida ? '<span style="color: #28a745;">✅ Concluída</span>' : '<span style="color: #ffc107;">⏳ Pendente</span>'}
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <button onclick="gerenciadorTarefas.toggleConcluida('${tarefa._id}', ${tarefa.concluida})" 
                                style="background: ${tarefa.concluida ? '#ffc107' : '#28a745'}; color: ${tarefa.concluida ? '#000' : 'white'}; border: none; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 12px;">
                            ${tarefa.concluida ? '↶ Desfazer' : '✓ Concluir'}
                        </button>
                        <button onclick="gerenciadorTarefas.editarTarefa('${tarefa._id}')" 
                                style="background: #007bff; color: white; border: none; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 12px;">
                            ✏️ Editar
                        </button>
                        <button onclick="gerenciadorTarefas.excluirTarefa('${tarefa._id}')" 
                                style="background: #dc3545; color: white; border: none; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 12px;">
                            🗑️ Excluir
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    getCorPrioridade(prioridade) {
        const cores = {
            alta: '#dc3545',
            media: '#ffc107', 
            baixa: '#28a745'
        };
        return cores[prioridade] || '#666';
    }

    atualizarEstatisticas() {
        const total = this.tarefas.length;
        const concluidas = this.tarefas.filter(t => t.concluida).length;
        const pendentes = total - concluidas;

        const totalElement = document.getElementById('total-tarefas');
        const concluidasElement = document.getElementById('tarefas-concluidas');
        const pendentesElement = document.getElementById('tarefas-pendentes');

        if (totalElement) totalElement.textContent = total;
        if (concluidasElement) concluidasElement.textContent = concluidas;
        if (pendentesElement) pendentesElement.textContent = pendentes;
    }

    async toggleConcluida(id, concluidaAtual) {
        try {
            const response = await fetch(`/api/tarefas/${id}`, {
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
                this.mostrarMensagem(`Tarefa ${!concluidaAtual ? 'concluída' : 'reaberta'} com sucesso!`);
                await this.carregarTarefas();
            } else {
                this.mostrarMensagem('Erro: ' + result.error, 'erro');
            }
        } catch (error) {
            console.error('❌ Erro:', error);
            this.mostrarMensagem('Erro ao atualizar tarefa', 'erro');
        }
    }

    async editarTarefa(id) {
        try {
            console.log(`✏️ Editando tarefa ${id}`);
            
            // Buscar dados atuais da tarefa
            const tarefa = this.tarefas.find(t => t._id === id);
            if (!tarefa) {
                this.mostrarMensagem('Tarefa não encontrada', 'erro');
                return;
            }

            // Criar modal de edição
            const modalHtml = `
                <div id="modal-editar-tarefa" style="
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0,0,0,0.5);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    z-index: 1000;
                ">
                    <div style="
                        background: white;
                        padding: 30px;
                        border-radius: 12px;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                        width: 90%;
                        max-width: 500px;
                    ">
                        <h3 style="margin: 0 0 20px 0; color: #333;">✏️ Editar Tarefa</h3>
                        
                        <div style="margin-bottom: 15px;">
                            <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #333;">Título</label>
                            <input type="text" id="editar-titulo" value="${tarefa.titulo}" style="
                                width: 100%;
                                padding: 10px;
                                border: 2px solid #ddd;
                                border-radius: 6px;
                                font-size: 14px;
                                box-sizing: border-box;
                            ">
                        </div>
                        
                        <div style="margin-bottom: 15px;">
                            <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #333;">Descrição</label>
                            <textarea id="editar-descricao" style="
                                width: 100%;
                                padding: 10px;
                                border: 2px solid #ddd;
                                border-radius: 6px;
                                font-size: 14px;
                                box-sizing: border-box;
                                resize: vertical;
                                min-height: 80px;
                            ">${tarefa.descricao || ''}</textarea>
                        </div>
                        
                        <div style="margin-bottom: 20px;">
                            <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #333;">Prioridade</label>
                            <select id="editar-prioridade" style="
                                width: 100%;
                                padding: 10px;
                                border: 2px solid #ddd;
                                border-radius: 6px;
                                font-size: 14px;
                                box-sizing: border-box;
                            ">
                                <option value="alta" ${tarefa.prioridade === 'alta' ? 'selected' : ''}>Alta</option>
                                <option value="media" ${tarefa.prioridade === 'media' ? 'selected' : ''}>Média</option>
                                <option value="baixa" ${tarefa.prioridade === 'baixa' ? 'selected' : ''}>Baixa</option>
                            </select>
                        </div>
                        
                        <div style="display: flex; gap: 10px; justify-content: flex-end;">
                            <button onclick="gerenciadorTarefas.fecharModal()" style="
                                background: #6c757d;
                                color: white;
                                border: none;
                                padding: 10px 20px;
                                border-radius: 6px;
                                cursor: pointer;
                                font-size: 14px;
                            ">Cancelar</button>
                            <button onclick="gerenciadorTarefas.salvarEdicaoTarefa('${id}')" style="
                                background: #007bff;
                                color: white;
                                border: none;
                                padding: 10px 20px;
                                border-radius: 6px;
                                cursor: pointer;
                                font-size: 14px;
                            ">Salvar Alterações</button>
                        </div>
                    </div>
                </div>
            `;

            // Adicionar modal ao DOM
            document.body.insertAdjacentHTML('beforeend', modalHtml);

        } catch (error) {
            console.error('❌ Erro ao abrir modal de edição:', error);
            this.mostrarMensagem('Erro ao abrir editor de tarefa', 'erro');
        }
    }

    fecharModal() {
        const modal = document.getElementById('modal-editar-tarefa');
        if (modal) {
            modal.remove();
        }
    }

    async salvarEdicaoTarefa(id) {
        try {
            const novoTitulo = document.getElementById('editar-titulo').value.trim();
            const novaDescricao = document.getElementById('editar-descricao').value.trim();
            const novaPrioridade = document.getElementById('editar-prioridade').value;

            if (!novoTitulo) {
                this.mostrarMensagem('O título é obrigatório!', 'erro');
                return;
            }

            console.log('💾 Salvando edição da tarefa:', { novoTitulo, novaDescricao, novaPrioridade });

            const response = await fetch(`/api/tarefas/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    titulo: novoTitulo,
                    descricao: novaDescricao,
                    prioridade: novaPrioridade
                })
            });

            const result = await response.json();

            if (result.success) {
                this.mostrarMensagem('Tarefa editada com sucesso!');
                this.fecharModal();
                await this.carregarTarefas();
            } else {
                this.mostrarMensagem('Erro ao editar tarefa: ' + result.error, 'erro');
            }
        } catch (error) {
            console.error('❌ Erro ao salvar edição:', error);
            this.mostrarMensagem('Erro ao salvar alterações', 'erro');
        }
    }

    async excluirTarefa(id) {
        if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return;

        try {
            const response = await fetch(`/api/tarefas/${id}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (result.success) {
                this.mostrarMensagem('Tarefa excluída com sucesso!');
                await this.carregarTarefas();
            } else {
                this.mostrarMensagem('Erro: ' + result.error, 'erro');
            }
        } catch (error) {
            console.error('❌ Erro:', error);
            this.mostrarMensagem('Erro ao excluir tarefa', 'erro');
        }
    }
}

// Inicializar quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Página carregada, inicializando gerenciador de tarefas...');
    window.gerenciadorTarefas = new GerenciadorTarefas();
});