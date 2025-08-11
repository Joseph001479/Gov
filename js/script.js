// Configuração da API para consulta de CPF
const API_CONFIG = {
    URL: 'https://apicpf.com/api/consulta',
    CHAVE: 'e60f79849c38ada80f1565aadb76df02d30c6fa440ef0c3e06dc3ee4d4d467d0'
};

// Armazenamento de valores por CPF
const VALORES_POR_CPF = {};

// Gerador de valores consistentes por CPF (>1200 com centavos)
function gerarValorParaCPF(cpf) {
    const cpfNumeros = cpf.replace(/\D/g, '');
    
    // Se já existe valor para este CPF, retorna o mesmo
    if (VALORES_POR_CPF[cpfNumeros]) {
        return VALORES_POR_CPF[cpfNumeros];
    }
    
    // Gera um valor único baseado no CPF (entre 1200.01 e 1500.99)
    const hash = cpfNumeros.split('').reduce((acc, num, idx) => {
        return acc + (parseInt(num) * (idx + 1));
    }, 0);
    
    const valorBase = 1200 + (hash % 301); // Varia entre 1200 e 1500
    const centavos = (hash % 98) + 1;     // Centavos entre 1 e 98
    const valorFinal = parseFloat(valorBase + (centavos / 100)).toFixed(2);
    
    // Armazena para consultas futuras
    VALORES_POR_CPF[cpfNumeros] = valorFinal;
    
    return valorFinal;
}

// Formata moeda brasileira
function formatarMoeda(valor) {
    return parseFloat(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2
    });
}

// Máscara para CPF (formato visual)
document.getElementById('cpfInput').addEventListener('input', function(e) {
    const value = this.value.replace(/\D/g, '');
    let formattedValue = '';
    
    if (value.length > 0) formattedValue += value.substring(0, 3);
    if (value.length > 3) formattedValue += '.' + value.substring(3, 6);
    if (value.length > 6) formattedValue += '.' + value.substring(6, 9);
    if (value.length > 9) formattedValue += '-' + value.substring(9, 11);
    
    this.value = formattedValue;
});

// Validação rigorosa de CPF
function validarCPF(cpf) {
    cpf = cpf.replace(/\D/g, '');
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    
    // Cálculo do primeiro dígito verificador
    let soma = 0;
    for (let i = 0; i < 9; i++) {
        soma += parseInt(cpf.charAt(i)) * (10 - i);
    }
    let resto = 11 - (soma % 11);
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.charAt(9))) return false;
    
    // Cálculo do segundo dígito verificador
    soma = 0;
    for (let i = 0; i < 10; i++) {
        soma += parseInt(cpf.charAt(i)) * (11 - i);
    }
    resto = 11 - (soma % 11);
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.charAt(10))) return false;
    
    return true;
}

// Formata data no padrão brasileiro
function formatarData(dataString) {
    if (!dataString) return 'Não informada';
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR');
}

// Formata gênero para texto completo
function formatarGenero(genero) {
    return genero === 'M' ? 'Masculino' : genero === 'F' ? 'Feminino' : 'Não informado';
}

// Consulta à API com tratamento completo
async function consultarAPI(cpf) {
    const cpfNumeros = cpf.replace(/\D/g, '');
    
    try {
        console.log(`Consultando CPF: ${cpfNumeros}`);
        const url = `${API_CONFIG.URL}?cpf=${cpfNumeros}`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'X-API-KEY': API_CONFIG.CHAVE,
                'Accept': 'application/json'
            }
        });

        console.log('Status:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('Detalhes do erro:', errorData);
            throw new Error(`Erro na API: ${response.status}`);
        }

        const result = await response.json();
        console.log('Dados completos:', result);
        
        if (!result.data) {
            throw new Error('Dados não encontrados na resposta');
        }

        return result.data;
        
    } catch (error) {
        console.error('Erro completo:', error);
        throw new Error(`Falha na consulta: ${error.message}`);
    }
}

// Exibe os dados na interface conforme a estrutura recebida
function exibirDados(cpfFormatado, dados) {
    // Elementos da interface
    const avatarElement = document.getElementById('userAvatar');
    const nomeElement = document.getElementById('userName');
    const cpfElement = document.getElementById('userCpf');
    const nascimentoElement = document.getElementById('valorData');
    const generoElement = document.getElementById('valorOrigem');
    const situacaoElement = document.getElementById('valorCodigo');
    const valorElement = document.getElementById('valorDisponivel');
    
    // Processa os dados recebidos
    const nomeCompleto = dados.nome || 'Nome não disponível';
    const primeiraLetra = nomeCompleto.charAt(0).toUpperCase();
    const dataNascimento = formatarData(dados.data_nascimento);
    const genero = formatarGenero(dados.genero);
    const cpf = dados.cpf ? dados.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : cpfFormatado;
    const valor = gerarValorParaCPF(cpf);

    // Atualiza a interface
    avatarElement.textContent = primeiraLetra;
    nomeElement.textContent = nomeCompleto;
    cpfElement.textContent = `CPF: ${cpf}`;
    nascimentoElement.textContent = `Nascimento: ${dataNascimento}`;
    generoElement.textContent = `Gênero: ${genero}`;
    situacaoElement.textContent = `Status: Válido`;
    valorElement.textContent = `Valor Disponível: ${formatarMoeda(valor)}`;
    
    // Mostra os resultados
    document.getElementById('loading').style.display = 'none';
    document.getElementById('resultado').style.display = 'block';
}

// Evento principal de consulta
document.getElementById('consultarBtn').addEventListener('click', async function() {
    const cpfInput = document.getElementById('cpfInput');
    const cpf = cpfInput.value;
    
    if (!validarCPF(cpf)) {
        alert('Por favor, insira um CPF válido com 11 dígitos.');
        cpfInput.focus();
        return;
    }
    
    // Mostra estado de carregamento
    document.getElementById('consultaForm').style.display = 'none';
    document.getElementById('loading').style.display = 'block';
    document.getElementById('resultado').style.display = 'none';
    
    try {
        const dados = await consultarAPI(cpf);
        exibirDados(cpf, dados);
        
    } catch (error) {
        console.error('Erro na consulta:', error);
        
        let errorMessage;
        if (error.message.includes('401')) {
            errorMessage = 'Acesso não autorizado - verifique sua chave API';
        } else if (error.message.includes('404')) {
            errorMessage = 'CPF não encontrado nos registros';
        } else if (error.message.includes('500')) {
            errorMessage = 'Serviço temporariamente indisponível';
        } else {
            errorMessage = error.message.replace('Falha na consulta: ', '');
        }
        
        alert(`Erro: ${errorMessage}`);
        
        // Restaura o formulário
        document.getElementById('loading').style.display = 'none';
        document.getElementById('consultaForm').style.display = 'block';
    }
});

// Eventos auxiliares
document.getElementById('resgatarBtn').addEventListener('click', function() {
    alert('Funcionalidade de resgate não aplicável a consultas de CPF');
});

document.getElementById('novaConsultaBtn').addEventListener('click', function() {
    document.getElementById('cpfInput').value = '';
    document.getElementById('resultado').style.display = 'none';
    document.getElementById('consultaForm').style.display = 'block';
});