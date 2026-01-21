document.addEventListener('DOMContentLoaded', restoreSettings);

document.getElementById('applyButton').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    if (tab) {
        chrome.tabs.sendMessage(tab.id, {action: "start"}, (response) => {
            handleResponse(response);
        });
    }
});

document.getElementById('stopButton').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    if (tab) {
        chrome.tabs.sendMessage(tab.id, {action: "stop"}, (response) => {
            if (response && response.status === "stopped") {
                document.getElementById('status').innerText = "Parando...";
            }
        });
    }
});

document.getElementById('addQaButton').addEventListener('click', addQA);

function handleResponse(response) {
    if (chrome.runtime.lastError) {
        console.error(chrome.runtime.lastError.message);
        document.getElementById('status').innerText = "Erro: Atualize a página do LinkedIn.";
    } else if (response) {
        if (response.status === "started") {
            document.getElementById('status').innerText = "Iniciado! Verifique o console.";
        } else if (response.status === "already_running") {
            document.getElementById('status').innerText = "Já está em execução.";
        }
    }
}

// --- Gerenciamento de Respostas (QA) ---

async function restoreSettings() {
    const result = await chrome.storage.local.get(['qaDatabase']);
    const qaList = result.qaDatabase || [];
    renderList(qaList);
}

function addQA() {
    const key = document.getElementById('newKey').value.trim();
    const value = document.getElementById('newValue').value.trim();

    if (!key || !value) {
        alert("Preencha palavra-chave e resposta.");
        return;
    }

    chrome.storage.local.get(['qaDatabase'], (result) => {
        const qaList = result.qaDatabase || [];
        qaList.push({ key, value });
        
        chrome.storage.local.set({ qaDatabase: qaList }, () => {
            renderList(qaList);
            document.getElementById('newKey').value = '';
            document.getElementById('newValue').value = '';
        });
    });
}

function removeQA(index) {
    chrome.storage.local.get(['qaDatabase'], (result) => {
        const qaList = result.qaDatabase || [];
        qaList.splice(index, 1);
        
        chrome.storage.local.set({ qaDatabase: qaList }, () => {
            renderList(qaList);
        });
    });
}

function renderList(list) {
    const container = document.getElementById('qaList');
    container.innerHTML = '';

    list.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'qa-item';
        div.innerHTML = `
            <input type="text" value="${item.key}" readonly style="background: #f0f0f0;">
            <input type="text" value="${item.value}" readonly style="background: #f0f0f0;">
            <button class="remove-btn">x</button>
        `;
        
        div.querySelector('.remove-btn').addEventListener('click', () => removeQA(index));
        container.appendChild(div);
    });
}
