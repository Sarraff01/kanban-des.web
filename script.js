
let tarefas = [];
let tarefaEmEdicao = null;
let graficoKanban = null;

const formTarefa = document.getElementById("formTarefa");
const campoTitulo = document.getElementById("titulo");
const campoDescricao = document.getElementById("descricao");
const campoPrioridade = document.getElementById("prioridade");
const campoPrazo = document.getElementById("prazo");
const tituloFormulario = document.getElementById("tituloFormulario");
const botaoSalvar = document.getElementById("botaoSalvar");
const botaoCancelar = document.getElementById("botaoCancelar");

function carregarTarefas() {
  const dadosSalvos = localStorage.getItem("kanbanEstadoOperacional");

  if (dadosSalvos) {
    tarefas = JSON.parse(dadosSalvos);
  }

  sincronizarEstadoQuadro();
}

function salvarTarefas() {
  localStorage.setItem("kanbanEstadoOperacional", JSON.stringify(tarefas));
}

formTarefa.addEventListener("submit", function(evento) {
  evento.preventDefault();

  if (!formTarefa.checkValidity()) {
    formTarefa.reportValidity();
    return;
  }

  if (tarefaEmEdicao === null) {
    const registroTarefaKanban = {
      id: Date.now().toString() + Math.random().toString(16).slice(2),
      titulo: campoTitulo.value.trim(),
      descricao: campoDescricao.value.trim(),
      prioridade: campoPrioridade.value,
      prazo: campoPrazo.value,
      situacao: "fazer"
    };

    tarefas.push(registroTarefaKanban);
  } else {
    const tarefa = tarefas.find(function(item) {
      return item.id === tarefaEmEdicao;
    });

    if (tarefa) {
      tarefa.titulo = campoTitulo.value.trim();
      tarefa.descricao = campoDescricao.value.trim();
      tarefa.prioridade = campoPrioridade.value;
      tarefa.prazo = campoPrazo.value;
    }
  }

  salvarTarefas();
  limparFormulario();
  sincronizarEstadoQuadro();
});

function editarTarefa(id) {
  const tarefa = tarefas.find(function(item) {
    return item.id === id;
  });

  if (!tarefa) return;

  tarefaEmEdicao = id;
  campoTitulo.value = tarefa.titulo;
  campoDescricao.value = tarefa.descricao;
  campoPrioridade.value = tarefa.prioridade;
  campoPrazo.value = tarefa.prazo;

  tituloFormulario.textContent = "Editar tarefa";
  botaoSalvar.textContent = "Salvar alterações";
  botaoCancelar.classList.remove("oculto");

  document.getElementById("tituloFormulario").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function limparFormulario() {
  formTarefa.reset();
  tarefaEmEdicao = null;
  tituloFormulario.textContent = "Cadastrar tarefa";
  botaoSalvar.textContent = "Adicionar tarefa";
  botaoCancelar.classList.add("oculto");
}

botaoCancelar.addEventListener("click", limparFormulario);

function excluirTarefa(id) {
  const confirmar = confirm("Tem certeza de que deseja excluir esta tarefa?");

  if (!confirmar) return;

  tarefas = tarefas.filter(function(tarefa) {
    return tarefa.id !== id;
  });

  if (tarefaEmEdicao === id) {
    limparFormulario();
  }

  salvarTarefas();
  sincronizarEstadoQuadro();
}

function movimentarTarefa(id, novaSituacao) {
  const tarefa = tarefas.find(function(item) {
    return item.id === id;
  });

  if (!tarefa) return;

  tarefa.situacao = novaSituacao;
  salvarTarefas();
  sincronizarEstadoQuadro();
}

function sincronizarEstadoQuadro() {
  const sequenciaVisualTarefas = {
    fazer: tarefas.filter(function(tarefa) {
      return tarefa.situacao === "fazer";
    }),
    andamento: tarefas.filter(function(tarefa) {
      return tarefa.situacao === "andamento";
    }),
    concluido: tarefas.filter(function(tarefa) {
      return tarefa.situacao === "concluido";
    })
  };

  const quantitativoSituacoes = {
    fazer: sequenciaVisualTarefas.fazer.length,
    andamento: sequenciaVisualTarefas.andamento.length,
    concluido: sequenciaVisualTarefas.concluido.length
  };

  mostrarTarefas("coluna-fazer", sequenciaVisualTarefas.fazer);
  mostrarTarefas("coluna-andamento", sequenciaVisualTarefas.andamento);
  mostrarTarefas("coluna-concluido", sequenciaVisualTarefas.concluido);

  document.getElementById("contador-fazer").textContent = quantitativoSituacoes.fazer;
  document.getElementById("contador-andamento").textContent = quantitativoSituacoes.andamento;
  document.getElementById("contador-concluido").textContent = quantitativoSituacoes.concluido;

  atualizarDistribuicaoKanban(quantitativoSituacoes);
}

function mostrarTarefas(idColuna, lista) {
  const coluna = document.getElementById(idColuna);
  coluna.innerHTML = "";

  if (lista.length === 0) {
    coluna.innerHTML = '<p class="vazio">Nenhuma tarefa nesta coluna.</p>';
    return;
  }

  lista.forEach(function(tarefa) {
    const cartao = document.createElement("article");
    cartao.className = "cartao prioridade-" + tarefa.prioridade;

    const titulo = document.createElement("h4");
    titulo.textContent = tarefa.titulo;

    const descricao = document.createElement("p");
    descricao.className = "descricao-cartao";
    descricao.textContent = tarefa.descricao;

    const detalhes = document.createElement("div");
    detalhes.className = "detalhes-cartao";

    const prioridade = document.createElement("span");
    prioridade.className = "prioridade";
    prioridade.textContent = "Prioridade: " + nomePrioridade(tarefa.prioridade);

    const prazo = document.createElement("span");
    prazo.textContent = "Prazo: " + formatarData(tarefa.prazo);

    detalhes.appendChild(prioridade);
    detalhes.appendChild(prazo);

    const acoes = document.createElement("div");
    acoes.className = "acoes-cartao";

    const botaoEditar = criarBotao("Editar", "botao-cartao", function() {
      editarTarefa(tarefa.id);
    });
    acoes.appendChild(botaoEditar);

    if (tarefa.situacao !== "fazer") {
      acoes.appendChild(criarBotao("← A fazer", "botao-cartao", function() {
        movimentarTarefa(tarefa.id, "fazer");
      }));
    }

    if (tarefa.situacao !== "andamento") {
      acoes.appendChild(criarBotao("Em andamento", "botao-cartao", function() {
        movimentarTarefa(tarefa.id, "andamento");
      }));
    }

    if (tarefa.situacao !== "concluido") {
      acoes.appendChild(criarBotao("Concluir →", "botao-cartao", function() {
        movimentarTarefa(tarefa.id, "concluido");
      }));
    }

    const botaoExcluir = criarBotao("Excluir", "botao-cartao botao-excluir", function() {
      excluirTarefa(tarefa.id);
    });
    acoes.appendChild(botaoExcluir);

    cartao.appendChild(titulo);
    cartao.appendChild(descricao);
    cartao.appendChild(detalhes);
    cartao.appendChild(acoes);
    coluna.appendChild(cartao);
  });
}

function criarBotao(texto, classe, acao) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = classe;
  botao.textContent = texto;
  botao.addEventListener("click", acao);
  return botao;
}

function nomePrioridade(prioridade) {
  if (prioridade === "baixa") return "Baixa";
  if (prioridade === "media") return "Média";
  return "Alta";
}

function formatarData(data) {
  if (!data) return "";
  const partes = data.split("-");
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

function atualizarDistribuicaoKanban(quantitativoSituacoes) {
  const valores = [
    quantitativoSituacoes.fazer,
    quantitativoSituacoes.andamento,
    quantitativoSituacoes.concluido
  ];

  const contexto = document.getElementById("graficoKanban").getContext("2d");

  if (graficoKanban === null) {
    graficoKanban = new Chart(contexto, {
      type: "pie",
      data: {
        labels: ["A fazer", "Em andamento", "Concluídas"],
        datasets: [{
          data: valores,
          backgroundColor: ["#929bad", "#e5a33c", "#36a879"],
          borderColor: "#ffffff",
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              padding: 18,
              usePointStyle: true,
              font: { size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: function(contexto) {
                return contexto.label + ": " + contexto.raw;
              }
            }
          }
        }
      }
    });
  } else {
    graficoKanban.data.datasets[0].data = valores;
    graficoKanban.update();
  }
}

carregarTarefas();
