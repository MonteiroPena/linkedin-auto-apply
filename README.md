# LinkedIn Auto Apply Extension 🤖

Uma extensão de Google Chrome **open-source** para automatizar candidaturas simplificadas ("Easy Apply") no LinkedIn. Desenvolvida com JavaScript moderno, focada em produtividade e personalização.

## ✨ Funcionalidades

*   **Automação Inteligente**: Percorre listas de vagas e aplica automaticamente.
*   **Filtro "Easy Apply"**: Identifica e clica apenas em vagas de candidatura simplificada, ignorando links externos.
*   **Banco de Respostas**: Preenche automaticamente perguntas comuns (ex: "Quantos anos de experiência?", "Pretensão salarial?") com base nas suas configurações.
*   **Navegação Humanizada**: Simula comportamento humano com pausas e scrolls para evitar bloqueios.
*   **Detecção de Erros**: Identifica campos obrigatórios não preenchidos e pula para a próxima vaga se necessário.
*   **Controle Total**: Botões de Iniciar e Parar a qualquer momento.

## 🚀 Como Instalar (Modo Desenvolvedor)

Como esta extensão ainda não está na Chrome Web Store, você deve instalá-la manualmente:

1.  **Baixe ou Clone** este repositório em uma pasta local.
2.  Abra o navegador Google Chrome.
3.  Digite `chrome://extensions` na barra de endereços e dê Enter.
4.  No canto superior direito, ative a chave **"Modo do desenvolvedor"**.
5.  Clique no botão **"Carregar sem compactação"** (Load unpacked).
6.  Selecione a pasta onde estão os arquivos do projeto (`manifest.json`, `content.js`, etc.).
7.  A extensão aparecerá na sua barra de ferramentas com o ícone do LinkedIn modificado.

## 📖 Como Usar

1.  **Acesse o LinkedIn**: Vá para a página de busca de vagas ("Jobs").
2.  **Filtre as Vagas**:
    *   Recomendamos ativar o filtro **"Candidatura Simplificada"** na busca do LinkedIn para melhores resultados.
3.  **Configure suas Respostas**:
    *   Clique no ícone da extensão.
    *   Em **"Banco de Respostas"**, adicione palavras-chave e suas respostas.
    *   *Exemplo*: Chave: `pretensão`, Resposta: `5000`. (Sempre que a pergunta contiver "pretensão", o bot preencherá "5000").
4.  **Inicie**:
    *   Clique em **"▶ Iniciar Automação"**.
    *   Não feche a aba. Você pode alternar para outra janela, mas deixe a aba do LinkedIn aberta.
5.  **Acompanhe**:
    *   Abra o Console do Desenvolvedor (`F12` > Aba `Console`) para ver logs detalhados do que o robô está fazendo.

## 🛠️ Estrutura do Código

O projeto foi refatorado seguindo padrões de desenvolvimento Sênior:

*   **`manifest.json`**: Configuração da extensão (Manifest V3).
*   **`content.js`**:
    *   **Arquitetura Orientada a Objetos**: Lógica encapsulada na classe `LinkedInBot`.
    *   **Configuração Centralizada**: Objeto `CONFIG` contendo todos os seletores CSS e textos, facilitando manutenção.
    *   **Utils**: Classe utilitária para manipulação de DOM e Logs.
*   **`popup.html` / `popup.js`**: Interface de usuário simples e limpa para controle.
*   **`background.js`**: Service worker para gerenciamento de estado (básico).

## ⚠️ Aviso Legal

Esta ferramenta é para fins educativos e de produtividade pessoal. O uso excessivo de automação pode infringir os termos de serviço do LinkedIn. Use com moderação e responsabilidade.

---
**Desenvolvido com ❤️ para ajudar na sua recolocação profissional.**
