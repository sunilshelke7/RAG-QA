/**
 * Main Application Logic for RAG Q&A System Workspace
 */

let apiClient;
let healthCheckInterval;
let currentQueryMode = 'standard'; // 'standard' | 'stream' | 'search'
const sessionUploads = [];

document.addEventListener('DOMContentLoaded', function() {
    apiClient = new APIClient();

    initializeTheme();
    initializeMobileSidebar();
    initializeDocumentUpload();
    initializeQueryForm();
    initializeStatusModal();
    initializeCollectionInfo();
    initializeHealthCheck();
    initializeChatDelegation();
    initializeTooltips();

    // Load vector stats right away
    refreshCollectionInfo();
});

/**
 * Theme toggle (Dark / Light) persisted in localStorage
 */
function initializeTheme() {
    const htmlEl = document.documentElement;
    const toggleBtn = document.getElementById('themeToggleBtn');
    const icon = document.getElementById('themeIcon');

    const savedTheme = localStorage.getItem('rag-theme') || 'dark';
    applyTheme(savedTheme);

    toggleBtn.addEventListener('click', () => {
        const nextTheme = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
        localStorage.setItem('rag-theme', nextTheme);
    });

    function applyTheme(theme) {
        htmlEl.setAttribute('data-theme', theme);
        icon.className = theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
    }
}

/**
 * Mobile Sidebar Drawer controls
 */
function initializeMobileSidebar() {
    const sidebar = document.getElementById('kbSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const openBtn = document.getElementById('openSidebarBtn');
    const closeBtn = document.getElementById('closeSidebarBtn');

    function openSidebar() {
        sidebar.classList.add('open');
        backdrop.classList.add('show');
    }

    function closeSidebar() {
        sidebar.classList.remove('open');
        backdrop.classList.remove('show');
    }

    openBtn?.addEventListener('click', openSidebar);
    closeBtn?.addEventListener('click', closeSidebar);
    backdrop?.addEventListener('click', closeSidebar);
}

/**
 * Event delegation for Copy buttons & Citation pills
 */
function initializeChatDelegation() {
    document.addEventListener('click', (e) => {
        // Copy answer or chunk excerpt
        const copyBtn = e.target.closest('.js-copy-text');
        if (copyBtn) {
            const targetType = copyBtn.dataset.copyTarget;
            let text = '';

            if (targetType === 'answer') {
                text = copyBtn.dataset.rawText || copyBtn.closest('.ai-card')?.querySelector('.answer-markdown')?.textContent || '';
            } else if (targetType === 'prev-pre') {
                text = copyBtn.closest('.accordion-body')?.querySelector('pre.source-content')?.textContent || '';
            }

            if (text) {
                copyToClipboard(text);
            }
            return;
        }

        // Citation pill click -> expand & scroll to source chunk
        const citeBtn = e.target.closest('.js-open-citation');
        if (citeBtn) {
            const targetSelector = citeBtn.dataset.target;
            const collapseEl = document.querySelector(targetSelector);
            if (collapseEl) {
                bootstrap.Collapse.getOrCreateInstance(collapseEl).show();
                setTimeout(() => {
                    collapseEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }, 150);
            }
        }
    });
}

/**
 * Document upload & drag-and-drop
 */
function initializeDocumentUpload() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const deleteBtn = document.getElementById('deleteCollectionBtn');

    dropZone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFileUpload(file);
            fileInput.value = '';
        }
    });

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
            handleFileUpload(files[0]);
        }
    });

    deleteBtn.addEventListener('click', handleDeleteCollection);
}

async function handleFileUpload(file) {
    const uploadResult = document.getElementById('uploadResult');
    const uploadProgress = document.getElementById('uploadProgress');
    const uploadProgressBar = document.getElementById('uploadProgressBar');
    const uploadFileNameLabel = document.getElementById('uploadFileNameLabel');
    const uploadStageLabel = document.getElementById('uploadStageLabel');

    uploadResult.innerHTML = '';

    const validation = validateFile(file);
    if (!validation.valid) {
        uploadResult.innerHTML = Components.errorAlert(validation.error);
        return;
    }

    uploadProgress.style.display = 'block';
    uploadFileNameLabel.textContent = file.name;
    uploadStageLabel.textContent = '0%';
    uploadProgressBar.style.width = '0%';

    try {
        const { data, error } = await apiClient.uploadDocument(file, (progress) => {
            const pct = Math.round(progress);
            uploadProgressBar.style.width = `${pct}%`;
            uploadStageLabel.textContent = pct >= 100 ? 'Indexing...' : `${pct}%`;
        });

        uploadProgress.style.display = 'none';

        if (error) {
            uploadResult.innerHTML = Components.errorAlert(error);
            showToast(error, 'error');
        } else {
            uploadResult.innerHTML = Components.uploadResult(data);
            showToast(`Indexed ${data.filename} (${data.chunks_created} chunks)`, 'success');

            sessionUploads.unshift({
                filename: data.filename,
                chunks: data.chunks_created,
                size: formatFileSize(file.size)
            });
            renderSessionUploads();
            refreshCollectionInfo();
        }
    } catch (err) {
        uploadProgress.style.display = 'none';
        uploadResult.innerHTML = Components.errorAlert('Upload failed: ' + err.message);
        showToast('Upload failed', 'error');
    }
}

function renderSessionUploads() {
    const list = document.getElementById('sessionUploadsList');
    const hint = document.getElementById('emptyDocsHint');

    if (sessionUploads.length === 0) {
        list.innerHTML = '';
        if (hint) list.appendChild(hint);
        return;
    }

    list.innerHTML = sessionUploads.map((item) => `
        <div class="session-doc-card">
            <div class="d-flex align-items-center gap-2 text-truncate">
                <i class="bi bi-file-earmark-check-fill text-success flex-shrink-0"></i>
                <div class="text-truncate">
                    <div class="fw-medium text-truncate">${escapeHtml(item.filename)}</div>
                    <div class="text-muted-xs">${escapeHtml(item.size)}</div>
                </div>
            </div>
            <span class="badge bg-info text-dark flex-shrink-0">${item.chunks} chunks</span>
        </div>
    `).join('');
}

function handleDeleteCollection() {
    showConfirmModal(
        'Clear Vector Collection',
        'This permanently deletes all indexed document vectors from Qdrant Cloud. Type DELETE to confirm.',
        async () => {
            const btn = document.getElementById('deleteCollectionBtn');
            btn.disabled = true;
            const { error } = await apiClient.deleteCollection();
            btn.disabled = false;

            if (error) {
                showToast(error, 'error');
            } else {
                showToast('Collection cleared', 'success');
                document.getElementById('uploadResult').innerHTML = '';
                sessionUploads.length = 0;
                renderSessionUploads();
                refreshCollectionInfo();
            }
        },
        true
    );
}

/**
 * Query Form, Mode Pills, Auto-Resize Composer & Starter Cards
 */
function initializeQueryForm() {
    const form = document.getElementById('queryForm');
    const questionInput = document.getElementById('questionInput');
    const charCounter = document.getElementById('charCounter');
    const useStreamingCheck = document.getElementById('useStreamingCheck');
    const includeSourcesCheck = document.getElementById('includeSourcesCheck');
    const enableEvaluationCheck = document.getElementById('enableEvaluationCheck');
    const clearBtn = document.getElementById('clearHistoryBtn');

    // Mode switcher
    document.querySelectorAll('#queryModeGroup .mode-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#queryModeGroup .mode-pill').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            currentQueryMode = btn.dataset.mode;

            if (currentQueryMode === 'stream') {
                useStreamingCheck.checked = true;
                includeSourcesCheck.checked = false;
                includeSourcesCheck.disabled = true;
                enableEvaluationCheck.checked = false;
                enableEvaluationCheck.disabled = true;
            } else if (currentQueryMode === 'search') {
                useStreamingCheck.checked = false;
                includeSourcesCheck.disabled = true;
                enableEvaluationCheck.checked = false;
                enableEvaluationCheck.disabled = true;
            } else {
                useStreamingCheck.checked = false;
                includeSourcesCheck.disabled = false;
                includeSourcesCheck.checked = true;
                enableEvaluationCheck.disabled = false;
            }
        });
    });

    // Starter prompt cards -> click immediately sends
    document.querySelectorAll('.prompt-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            questionInput.value = chip.dataset.prompt;
            questionInput.dispatchEvent(new Event('input'));
            form.requestSubmit();
        });
    });

    // Auto-resize textarea + character counter
    questionInput.addEventListener('input', () => {
        questionInput.style.height = 'auto';
        questionInput.style.height = Math.min(questionInput.scrollHeight, 160) + 'px';

        const length = questionInput.value.length;
        charCounter.textContent = `${length}/1000`;
        charCounter.classList.toggle('warning', length > 850 && length <= 950);
        charCounter.classList.toggle('danger', length > 950);
    });

    // Enter to submit, Shift+Enter for newline
    questionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            form.requestSubmit();
        }
    });

    clearBtn.addEventListener('click', () => {
        document.getElementById('resultsArea').innerHTML = '';
        document.getElementById('welcomeStage').style.display = 'block';
        clearBtn.style.display = 'none';
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleQuerySubmit();
    });
}

function createTurn(question) {
    const welcome = document.getElementById('welcomeStage');
    const resultsArea = document.getElementById('resultsArea');
    const clearBtn = document.getElementById('clearHistoryBtn');

    if (welcome) welcome.style.display = 'none';
    clearBtn.style.display = 'inline-flex';

    const turn = document.createElement('div');
    turn.className = 'chat-turn';
    turn.innerHTML = `
        <div class="user-bubble-row">
            <div class="user-bubble">${escapeHtml(question)}</div>
        </div>
        <div class="assistant-row">
            <div class="ai-avatar"><i class="bi bi-stars"></i></div>
            <div class="ai-card"></div>
        </div>
    `;

    resultsArea.appendChild(turn);
    scrollChatToBottom();

    return turn.querySelector('.ai-card');
}

function scrollChatToBottom() {
    const chatFeed = document.getElementById('chatFeed');
    chatFeed.scrollTo({ top: chatFeed.scrollHeight, behavior: 'smooth' });
}

async function handleQuerySubmit() {
    const questionInput = document.getElementById('questionInput');
    const question = questionInput.value.trim();
    const submitBtn = document.getElementById('submitQueryBtn');

    const includeSources = document.getElementById('includeSourcesCheck').checked;
    const enableEvaluation = document.getElementById('enableEvaluationCheck').checked;

    const validation = validateQuestion(question);
    if (!validation.valid) {
        showToast(validation.error, 'error');
        return;
    }

    // Clear input immediately like real chat apps
    questionInput.value = '';
    questionInput.style.height = 'auto';
    document.getElementById('charCounter').textContent = '0/1000';

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';

    try {
        if (currentQueryMode === 'stream') {
            await handleStreamingQuery(question);
        } else if (currentQueryMode === 'search') {
            await handleSearchQuery(question);
        } else {
            await handleStandardQuery(question, includeSources, enableEvaluation);
        }
    } catch (err) {
        const aiCard = createTurn(question);
        aiCard.innerHTML = Components.errorAlert(err.message);
        showToast('Query failed', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="bi bi-arrow-up"></i>';
    }
}

async function handleStandardQuery(question, includeSources, enableEvaluation) {
    const aiCard = createTurn(question);
    aiCard.innerHTML = Components.thinkingSkeleton('Searching Qdrant & generating answer...');

    const { data, error } = await apiClient.query(question, includeSources, enableEvaluation);

    if (error) {
        aiCard.innerHTML = Components.errorAlert(error);
        showToast(error, 'error');
        return;
    }

    aiCard.innerHTML = Components.answerCard(data);
    initializeTooltips();
    scrollChatToBottom();
}

async function handleSearchQuery(question) {
    const aiCard = createTurn(question);
    aiCard.innerHTML = Components.thinkingSkeleton('Running semantic vector search...');

    const { data, error } = await apiClient.searchDocuments(question);

    if (error) {
        aiCard.innerHTML = Components.errorAlert(error);
        showToast(error, 'error');
        return;
    }

    aiCard.innerHTML = Components.searchCard(data);
    scrollChatToBottom();
}

async function handleStreamingQuery(question) {
    const aiCard = createTurn(question);
    const streamId = `stream-${Date.now()}`;

    aiCard.innerHTML = `
        <div class="ai-card-header">
            <span class="ai-role-label"><i class="bi bi-broadcast me-1"></i>Streaming</span>
            <button type="button" class="copy-btn js-copy-text" data-copy-target="answer">
                <i class="bi bi-clipboard me-1"></i>Copy
            </button>
        </div>
        <div class="answer-markdown" id="${streamId}">${Components.streamingCursor()}</div>
    `;

    const answerDiv = document.getElementById(streamId);
    let fullAnswer = '';

    const { error } = await apiClient.queryStream(question, (chunk) => {
        fullAnswer += chunk;
        answerDiv.innerHTML = Components.formatMarkdown(fullAnswer) + Components.streamingCursor();
        scrollChatToBottom();
    });

    if (error) {
        aiCard.innerHTML = Components.errorAlert(error);
        showToast(error, 'error');
        return;
    }

    answerDiv.innerHTML = Components.formatMarkdown(fullAnswer);
    const copyBtn = aiCard.querySelector('.js-copy-text');
    if (copyBtn) copyBtn.dataset.rawText = fullAnswer;
    const roleLabel = aiCard.querySelector('.ai-role-label');
    if (roleLabel) roleLabel.innerHTML = '<i class="bi bi-stars me-1"></i>Assistant (Streamed)';
}

/**
 * System Status Modal
 */
function initializeStatusModal() {
    const modalEl = document.getElementById('systemModal');
    const refreshBtn = document.getElementById('refreshStatusBtn');

    modalEl?.addEventListener('shown.bs.modal', refreshStatusInfo);
    refreshBtn?.addEventListener('click', refreshStatusInfo);
}

async function refreshStatusInfo() {
    const healthContent = document.getElementById('healthStatusContent');
    const readinessContent = document.getElementById('readinessStatusContent');
    const lastUpdated = document.getElementById('lastUpdated');
    const refreshBtn = document.getElementById('refreshStatusBtn');

    if (refreshBtn) refreshBtn.disabled = true;
    healthContent.innerHTML = Components.loadingSpinner();
    readinessContent.innerHTML = Components.loadingSpinner();

    const { data: healthData, error: healthError } = await apiClient.healthCheck();
    if (healthError) {
        healthContent.innerHTML = Components.errorAlert(healthError);
    } else {
        healthContent.innerHTML = `
            ${Components.statusItem('Status', healthData.status, 'bg-success')}
            ${Components.statusItem('Version', healthData.version, 'bg-info text-dark')}
            ${Components.statusItem('Timestamp', formatTimestamp(healthData.timestamp), 'bg-secondary')}
        `;
    }

    const { data: readinessData, error: readinessError } = await apiClient.readinessCheck();
    if (readinessError) {
        readinessContent.innerHTML = Components.errorAlert(readinessError);
    } else {
        const qdrantStatus = readinessData.qdrant_connected ? 'Connected' : 'Disconnected';
        const qdrantBadge = readinessData.qdrant_connected ? 'bg-success' : 'bg-danger';

        readinessContent.innerHTML = `
            ${Components.statusItem('Status', readinessData.status, 'bg-success')}
            ${Components.statusItem('Qdrant', qdrantStatus, qdrantBadge)}
            ${readinessData.collection_info ? Components.statusItem('Collection', readinessData.collection_info.name, 'bg-info text-dark') : ''}
            ${readinessData.collection_info ? Components.statusItem('Vectors', readinessData.collection_info.points_count.toString(), 'bg-primary') : ''}
        `;
    }

    lastUpdated.textContent = new Date().toLocaleTimeString();
    if (refreshBtn) refreshBtn.disabled = false;
}

/**
 * Collection Info Sidebar Stats
 */
function initializeCollectionInfo() {
    document.getElementById('refreshInfoBtn')?.addEventListener('click', refreshCollectionInfo);
}

async function refreshCollectionInfo() {
    const content = document.getElementById('collectionInfoContent');
    const docCountEl = document.getElementById('docCount');

    const { data, error } = await apiClient.getCollectionInfo();

    if (error) {
        if (content) content.innerHTML = '';
        if (docCountEl) docCountEl.textContent = '-';
        return;
    }

    if (docCountEl) docCountEl.textContent = data.total_documents;

    if (content) {
        const formattedStatus = data.status.charAt(0).toUpperCase() + data.status.slice(1);
        content.innerHTML = `
            <div class="mini-stat-box">
                <div class="mini-stat-val" title="${escapeHtml(data.collection_name)}">${escapeHtml(data.collection_name)}</div>
                <div class="mini-stat-lbl">Collection</div>
            </div>
            <div class="mini-stat-box">
                <div class="mini-stat-val">${escapeHtml(formattedStatus)}</div>
                <div class="mini-stat-lbl">Qdrant Index</div>
            </div>
        `;
    }
}

/**
 * Health check polling
 */
function initializeHealthCheck() {
    updateHealthIndicator();
    healthCheckInterval = setInterval(updateHealthIndicator, 30000);
}

async function updateHealthIndicator() {
    const healthStatus = document.getElementById('healthStatus');

    const { data, error } = await apiClient.readinessCheck();

    if (error) {
        healthStatus.innerHTML = `
            <span class="status-dot unhealthy"></span>
            <span>Offline</span>
        `;
    } else {
        const isHealthy = data.status === 'ready' && data.qdrant_connected;
        healthStatus.innerHTML = `
            <span class="status-dot ${isHealthy ? 'healthy' : 'unhealthy'}"></span>
            <span>${isHealthy ? 'System Live' : 'Degraded'}</span>
        `;
    }
}

window.addEventListener('beforeunload', () => {
    if (healthCheckInterval) {
        clearInterval(healthCheckInterval);
    }
});
