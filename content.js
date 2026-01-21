/**
 * LinkedIn Auto Apply Extension
 * 
 * Arquitetura: Class-Based
 * Padrão: Singleton Pattern (para o Bot)
 * Objetivo: Automatizar candidaturas simplificadas no LinkedIn de forma robusta e modular.
 */

// =================================================================================
// 1. CONFIGURAÇÃO E CONSTANTES
// =================================================================================
const CONFIG = {
    // Tempo de espera padrão entre ações (ms)
    delays: {
        step: 1500,
        loadDetails: 3000,
        modalOpen: 2000,
        submit: 4000,
        errorCheck: 1000,
        afterSuccess: 2000
    },

    // Seletores CSS utilizados
    selectors: {
        jobCard: '.job-card-container',
        jobCardFallback: 'li.jobs-search-results__list-item',
        jobTitle: '.job-card-list__title',
        jobFooter: '.job-card-list__footer-wrapper',
        detailsContainer: '.jobs-details__main-content',
        
        // Botões de Aplicação
        easyApplyBtn: [
            'button.jobs-apply-button.artdeco-button--primary',
            'button[aria-label*="Candidatura simplificada"]',
            'button[aria-label*="Easy Apply"]',
            '.jobs-apply-button--top-card button',
            '.jobs-apply-button button',
            'button.jobs-apply-button'
        ],

        // Modais
        modal: ['.jobs-easy-apply-content', '.jobs-easy-apply-modal', '.artdeco-modal'],
        errorMsg: '.artdeco-inline-feedback--error',
        successHeader: 'h2#post-apply-modal-main-header',
        
        // Botões de Controle do Modal
        dismissBtn: 'button[aria-label="Dismiss"], button[aria-label="Fechar"], .artdeco-modal__dismiss',
        discardBtn: 'button[data-control-name="discard_application_confirm_btn"]'
    },

    // Textos para identificação de botões (multilíngue)
    texts: {
        easyApply: ["candidatura simplificada", "easy apply", "solicitud sencilla", "candidatura fácil"],
        submit: ['submit application', 'enviar candidatura', 'enviar'],
        next: ['continue to next step', 'avançar', 'next', 'próximo'],
        review: ['review your application', 'revisar sua candidatura', 'revisar'],
        done: ['done', 'concluído', 'concluir'],
        discard: ['descartar', 'discard']
    }
};

// =================================================================================
// 2. UTILITÁRIOS (HELPERS)
// =================================================================================
class Utils {
    static sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    static log(message, type = 'info') {
        const prefix = "[LinkedIn AutoApply]";
        if (type === 'error') console.error(`${prefix} ❌ ${message}`);
        else if (type === 'success') console.log(`${prefix} ✅ ${message}`);
        else if (type === 'warn') console.log(`${prefix} ⚠️ ${message}`);
        else console.log(`${prefix} ℹ️ ${message}`);
    }

    /**
     * Verifica se um texto está presente no innerText ou aria-label de um elemento
     */
    static matchesText(element, targetTexts) {
        if (!element) return false;
        const text = (element.innerText || "").toLowerCase();
        const aria = (element.ariaLabel || "").toLowerCase();
        return targetTexts.some(t => text.includes(t) || aria.includes(t));
    }

    /**
     * Busca um botão dentro de um container baseado em uma lista de textos
     */
    static findButtonByText(container, texts) {
        const buttons = container.querySelectorAll('button');
        for (const btn of buttons) {
            if (btn.disabled || btn.offsetParent === null) continue; // Ignorar invisíveis/desabilitados
            if (this.matchesText(btn, texts)) return btn;
        }
        return null;
    }
}

// =================================================================================
// 3. CLASSE DO BOT (LÓGICA PRINCIPAL)
// =================================================================================
class LinkedInBot {
    constructor() {
        this.isRunning = false;
        this.qaDatabase = [];
        this.initMessageListener();
        Utils.log("Bot inicializado e pronto.");
    }

    initMessageListener() {
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.action === "start") {
                this.start();
                sendResponse({ status: "started" });
            } else if (request.action === "stop") {
                this.stop();
                sendResponse({ status: "stopped" });
            }
        });
    }

    async start() {
        if (this.isRunning) {
            Utils.log("Já está em execução.", 'warn');
            return;
        }

        this.isRunning = true;
        Utils.log("Iniciando automação...");

        // Carregar banco de respostas
        const storage = await chrome.storage.local.get(['qaDatabase']);
        this.qaDatabase = storage.qaDatabase || [];
        Utils.log(`Banco de Respostas carregado: ${this.qaDatabase.length} itens.`);

        await this.processJobQueue();
    }

    stop() {
        this.isRunning = false;
        Utils.log("Parando automação...", 'warn');
    }

    /**
     * Loop principal que percorre as vagas
     */
    async processJobQueue() {
        let jobCards = document.querySelectorAll(CONFIG.selectors.jobCard);
        if (jobCards.length === 0) jobCards = document.querySelectorAll(CONFIG.selectors.jobCardFallback);

        Utils.log(`Encontradas ${jobCards.length} vagas.`);

        if (jobCards.length === 0) {
            alert("Nenhuma vaga encontrada. Verifique se está na página de busca.");
            this.stop();
            return;
        }

        for (let i = 0; i < jobCards.length; i++) {
            if (!this.isRunning) break;

            const card = jobCards[i];
            
            try {
                await this.processSingleJob(card, i + 1, jobCards.length);
            } catch (error) {
                Utils.log(`Erro na vaga ${i + 1}: ${error.message}`, 'error');
            }

            await Utils.sleep(CONFIG.delays.afterSuccess);
        }

        Utils.log("Fila de vagas finalizada.");
        this.stop();
        alert("Fim da lista de vagas visíveis.");
    }

    /**
     * Processa uma única vaga
     */
    async processSingleJob(card, index, total) {
        Utils.log(`--------------------------------------------------`);
        Utils.log(`Processando vaga ${index}/${total}`);

        // 1. Verificação Visual (Já aplicada?)
        const footer = card.querySelector(CONFIG.selectors.jobFooter);
        if (footer && footer.innerText.includes('Candidatura enviada')) {
            Utils.log("Vaga já aplicada (visual). Pulando...", 'warn');
            return;
        }

        // 2. Selecionar Vaga (Scroll e Click)
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await Utils.sleep(500);

        // Lógica de clique seguro (evitar navegação)
        if (card.tagName !== 'A') {
            card.click();
        } else {
            const title = card.querySelector(CONFIG.selectors.jobTitle);
            if (title) title.click();
        }

        Utils.log("Aguardando detalhes...");
        await Utils.sleep(CONFIG.delays.loadDetails);

        // 3. Buscar Botão de Aplicação
        const applyBtn = this.findApplyButton();
        if (!applyBtn) {
            Utils.log("Botão 'Candidatura Simplificada' não encontrado. Pulando.", 'warn');
            return;
        }

        Utils.log("Botão detectado. Clicando...", 'success');
        applyBtn.click();
        await Utils.sleep(CONFIG.delays.modalOpen);

        // 4. Lidar com o Modal
        const modal = document.querySelector(CONFIG.selectors.modal.join(', '));
        if (modal) {
            const success = await this.handleModalFlow(modal);
            if (success) Utils.log("Candidatura finalizada com sucesso!", 'success');
            else Utils.log("Candidatura falhou ou cancelada.", 'error');
            
            // Esperar modal fechar visualmente
            await Utils.sleep(CONFIG.delays.afterSuccess);
        } else {
            Utils.log("Modal não abriu.", 'error');
        }
    }

    /**
     * Encontra o botão de candidatura simplificada usando estratégia robusta
     */
    findApplyButton() {
        // Estratégia 1: Seletores CSS Específicos
        for (const selector of CONFIG.selectors.easyApplyBtn) {
            const btn = document.querySelector(selector);
            if (btn && Utils.matchesText(btn, CONFIG.texts.easyApply)) {
                return btn;
            }
        }

        // Estratégia 2: Busca Profunda no Container de Detalhes
        const container = document.querySelector(CONFIG.selectors.detailsContainer) || document.body;
        return Utils.findButtonByText(container, CONFIG.texts.easyApply);
    }

    /**
     * Gerencia o fluxo de passos dentro do modal (Formulário -> Avançar -> Enviar)
     */
    async handleModalFlow(modal) {
        let maxSteps = 25; // Prevenção de loop infinito
        let step = 0;

        while (step < maxSteps && this.isRunning) {
            step++;
            await Utils.sleep(CONFIG.delays.step);

            // Verificar se modal ainda existe
            if (!document.querySelector(CONFIG.selectors.modal.join(', '))) {
                Utils.log("Modal fechou inesperadamente.", 'warn');
                return false;
            }

            // A. Preencher Formulários
            await this.fillForm(modal);

            // B. Tentar Ações (Prioridade: Concluir > Enviar > Avançar > Revisar)
            
            // 1. Sucesso/Conclusão
            if (await this.checkSuccessAndClose(modal)) return true;

            // 2. Enviar (Submit)
            const submitBtn = Utils.findButtonByText(modal, CONFIG.texts.submit);
            if (submitBtn) {
                Utils.log("Ação: Enviar Candidatura");
                submitBtn.click();
                await Utils.sleep(CONFIG.delays.submit);
                // Verificar sucesso após envio
                if (await this.checkSuccessAndClose(modal)) return true;
                continue;
            }

            // 3. Avançar (Next)
            const nextBtn = Utils.findButtonByText(modal, CONFIG.texts.next);
            if (nextBtn) {
                Utils.log("Ação: Avançar");
                nextBtn.click();
                
                // Checar erros de validação
                await Utils.sleep(CONFIG.delays.errorCheck);
                if (modal.querySelector(CONFIG.selectors.errorMsg)) {
                    Utils.log("Erro de validação detectado. Abortando vaga.", 'error');
                    await this.dismissModal();
                    return false;
                }
                continue;
            }

            // 4. Revisar (Review)
            const reviewBtn = Utils.findButtonByText(modal, CONFIG.texts.review);
            if (reviewBtn) {
                Utils.log("Ação: Revisar");
                reviewBtn.click();
                continue;
            }

            Utils.log("Nenhuma ação disponível. Aguardando...", 'warn');
        }

        Utils.log("Timeout do modal.", 'error');
        await this.dismissModal();
        return false;
    }

    /**
     * Verifica se a candidatura foi enviada e fecha o modal
     */
    async checkSuccessAndClose(modal) {
        const successHeader = document.querySelector(CONFIG.selectors.successHeader);
        const doneBtn = Utils.findButtonByText(modal, CONFIG.texts.done);

        const isSuccessText = successHeader && 
            (successHeader.innerText.includes('enviada') || successHeader.innerText.includes('sent'));

        if (isSuccessText || doneBtn) {
            if (doneBtn) {
                Utils.log("Clicando em 'Concluído'...");
                doneBtn.click();
            } else {
                await this.dismissModal();
            }
            return true;
        }
        return false;
    }

    /**
     * Preenche campos do formulário com base no Banco de Respostas
     */
    async fillForm(modal) {
        if (this.qaDatabase.length === 0) return;

        const inputs = modal.querySelectorAll('input[type="text"], input[type="number"], textarea');
        
        for (const input of inputs) {
            if (input.value && input.value.trim() !== "") continue; // Pular preenchidos

            // Identificar Label
            let labelText = "";
            const id = input.id;
            
            if (id) {
                const label = modal.querySelector(`label[for="${id}"]`);
                if (label) labelText = label.innerText;
            }
            
            if (!labelText) {
                const parentLabel = input.closest('label');
                if (parentLabel) labelText = parentLabel.innerText;
            }
            
            if (!labelText) { // Tentar irmão anterior
                const prev = input.previousElementSibling;
                if (prev && prev.tagName === 'LABEL') labelText = prev.innerText;
            }

            if (!labelText) continue;

            // Buscar resposta no banco
            const normalizedLabel = labelText.toLowerCase();
            const match = this.qaDatabase.find(item => normalizedLabel.includes(item.key.toLowerCase()));

            if (match) {
                Utils.log(`Preenchendo "${labelText}" com: ${match.value}`);
                input.value = match.value;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
                await Utils.sleep(300);
            }
        }
    }

    /**
     * Fecha o modal (Descartar candidatura)
     */
    async dismissModal() {
        const closeBtn = document.querySelector(CONFIG.selectors.dismissBtn);
        if (closeBtn) {
            closeBtn.click();
            await Utils.sleep(1000);
            const discardBtn = Utils.findButtonByText(document, CONFIG.texts.discard);
            if (discardBtn) discardBtn.click();
        }
    }
}

// Instanciar o Bot
const bot = new LinkedInBot();
