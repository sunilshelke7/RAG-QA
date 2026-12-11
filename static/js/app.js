/**
 * Main Application Logic for RAG Q&A System
 */

let apiClient;
let healthCheckInterval;
let currentQueryMode = 'standard'; // 'standard' | 'stream' | 'search'
const sessionUploads = [];

document.addEventListener('DOMContentLoaded', function() {
    apiClient = new APIClient();

    initializeTheme();
    initializeQuickNavigation();
    initializeDocumentUpload();
    initializeQueryForm();
    initializeStatusTab();
    initializeCollectionInfo();
    initializeHealthCheck();
    initializeCopyHandlers();
    initializeTooltips();
    setupTabListeners();

    // Populate navbar vector count immediately on page load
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
 * Hero step pills & Go-to-QA CTA
 */
function initializeQuickNavigation() {
    const uploadStep = document.getElementById('quickStepUpload');
    const askStep = document.getElementById('quickStepAsk');
    const goToQaBtn = document.getElementById('goToQaBtn');

    uploadStep.addEventListener('click', () => {
        bootstrap.Tab.getOrCreateInstance(document.getElementById('documents-tab')).show();
    });

    askStep.addEventListener('click', () => {
        bootstrap.Tab.getOrCreateInstance(document.getElementById('qa-tab')).show();
        document.getElementById('questionInput').focus();
    });

    if (goToQaBtn) {
        goToQaBtn.addEventListener('click', () => {
            bootstrap.Tab.getOrCreateInstance(document.getElementById('qa-tab')).show();
            document.getElementById('questionInput').focus();
        });
    }
}

/**
 * Event delegation for Copy Answer & Copy Chunk buttons
 */
function initializeCopyHandlers() {
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.js-copy-text');
        if (!btn) return;

        const targetType = btn.dataset.copyTarget;
        let text = '';

        if (targetType === 'answer') {
            const card = btn.closest('.answer-card');
            text = card?.querySelector('.answer-text')?.textContent || '';
        } else if (targetType === 'prev-pre') {
            const body = btn.closest('.accordion-body');
            text = body?.querySelector('pre.source-content')?.textContent || '';
        }

        if (text) {
            copyToClipboard(text);
        }
    });
}

/**
 * Initialize document upload functionality
 */
function initializeDocumentUpload() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const deleteBtn = document.getElementById('deleteCollectionBtn');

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

/**
 * Handle file upload
 */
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
    uploadFileNameLabel.textContent = `${file.name} (${formatFileSize(file.size)})`;
    uploadStageLabel.textContent = 'Uploading...';
    uploadProgressBar.style.width = '0%';
    uploadProgressBar.textContent = '0%';

    try {
        const { data, error } = await apiClient.uploadDocument(file, (progress) => {
            const percent = Math.round(progress);
            uploadProgressBar.style.width = `${percent}%`;
            uploadProgressBar.textContent = `${percent}%`;
            if (percent >= 100) {
                uploadStageLabel.textContent = 'Chunking & indexing vectors...';
            }
        });

        uploadProgress.style.display = 'none';

        if (error) {
            uploadResult.innerHTML = Components.errorAlert(error);
            showToast(error, 'error');
        } else {
            uploadResult.innerHTML = Components.uploadResult(data);
            showToast(`Successfully uploaded ${data.filename}`, 'success');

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
    const container = document.getElementById('sessionUploadsContainer');
    const list = document.getElementById('sessionUploadsList');

    if (sessionUploads.length === 0) {
        container.style.display = 'none';
        list.innerHTML = '';
        return;
    }

    container.style.display = 'block';
    list.innerHTML = sessionUploads.map((item) => `
        <div class="session-upload-item">
            <div class="d-flex align-items-center gap-2">
                <i class="bi bi-file-earmark-check text-success"></i>
                <span class="fw-medium">${escapeHtml(item.filename)}</span>
                <span class="text-muted-theme small">(${escapeHtml(item.size)})</span>
            </div>
            <span class="badge bg-info text-dark">${item.chunks} chunks</span>
        </div>
    `).join('');
}

/**
 * Handle delete collection
 */
function handleDeleteCollection() {
    showConfirmModal(
        'Delete Collection',
        'This will permanently delete all documents from the collection. This action cannot be undone. Type DELETE to confirm.',
        async () => {
            const btn = document.getElementById('deleteCollectionBtn');
            setButtonLoading(btn, true, 'Deleting...');

            const { error } = await apiClient.deleteCollection();

            setButtonLoading(btn, false);

            if (error) {
                showToast(error, 'error');
            } else {
                showToast('Collection deleted successfully', 'success');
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
 * Initialize query form, mode selector, chips, and shortcuts
 */
function initializeQueryForm() {
    const form = document.getElementById('queryForm');
    const questionInput = document.getElementById('questionInput');
    const charCounter = document.getElementById('charCounter');
    const useStreamingCheck = document.getElementById('useStreamingCheck');
    const includeSourcesCheck = document.getElementById('includeSourcesCheck');
    const enableEvaluationCheck = document.getElementById('enableEvaluationCheck');
    const submitBtn = document.getElementById('submitQueryBtn');
    const clearBtn = document.getElementById('clearHistoryBtn');

    // Mode switcher buttons
    document.querySelectorAll('#queryModeGroup .mode-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#queryModeGroup .mode-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            currentQueryMode = btn.dataset.mode;

            if (currentQueryMode === 'stream') {
                useStreamingCheck.checked = true;
                includeSourcesCheck.checked = false;
                includeSourcesCheck.disabled = true;
                enableEvaluationCheck.checked = false;
                enableEvaluationCheck.disabled = true;
                submitBtn.innerHTML = '<i class="bi bi-broadcast me-2"></i>Stream Answer';
            } else if (currentQueryMode === 'search') {
                useStreamingCheck.checked = false;
                includeSourcesCheck.disabled = true;
                enableEvaluationCheck.checked = false;
                enableEvaluationCheck.disabled = true;
                submitBtn.innerHTML = '<i class="bi bi-search me-2"></i>Search Documents';
            } else {
                useStreamingCheck.checked = false;
                includeSourcesCheck.disabled = false;
                includeSourcesCheck.checked = true;
                enableEvaluationCheck.disabled = false;
                submitBtn.innerHTML = '<i class="bi bi-send-fill me-2"></i>Ask Question';
            }
        });
    });

    // Prompt suggestion chips
    document.querySelectorAll('.prompt-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            questionInput.value = chip.dataset.prompt;
            questionInput.dispatchEvent(new Event('input'));
            questionInput.focus();
        });
    });

    // Character counter
    questionInput.addEventListener('input', () => {
        const length = questionInput.value.length;
        charCounter.textContent = `${length} / 1000`;
        charCounter.classList.toggle('warning', length > 850 && length <= 950);
        charCounter.classList.toggle('danger', length > 950);
    });

    // Ctrl+Enter / Cmd+Enter submit
    questionInput.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            form.requestSubmit();
        }
    });

    clearBtn.addEventListener('click', () => {
        document.getElementById('resultsArea').innerHTML = '';
        clearBtn.style.display = 'none';
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleQuerySubmit();
    });
}

/**
 * Handle query submission across all 3 modes
 */
async function handleQuerySubmit() {
    const questionInput = document.getElementById('questionInput');
    const question = questionInput.value.trim();
    const submitBtn = document.getElementById('submitQueryBtn');
    const clearBtn = document.getElementById('clearHistoryBtn');

    const includeSources = document.getElementById('includeSourcesCheck').checked;
    const enableEvaluation = document.getElementById('enableEvaluationCheck').checked;

    const validation = validateQuestion(question);
    if (!validation.valid) {
        showToast(validation.error, 'error');
        return;
    }

    setButtonLoading(submitBtn, true, currentQueryMode === 'search' ? 'Searching...' : 'Thinking...');

    try {
        if (currentQueryMode === 'stream') {
            await handleStreamingQuery(question);
        } else if (currentQueryMode === 'search') {
            await handleSearchQuery(question);
        } else {
            await handleStandardQuery(question, includeSources, enableEvaluation);
        }
        clearBtn.style.display = 'inline-block';
    } catch (err) {
        prependTurnCard(Components.errorAlert(err.message));
        showToast('Query failed', 'error');
    } finally {
        setButtonLoading(submitBtn, false);
    }
}

function prependTurnCard(innerHtml) {
    const resultsArea = document.getElementById('resultsArea');
    const wrapper = document.createElement('div');
    wrapper.className = 'qa-turn-card';
    wrapper.innerHTML = innerHtml;
    resultsArea.prepend(wrapper);
    return wrapper;
}

/**
 * Handle standard Q&A query
 */
async function handleStandardQuery(question, includeSources, enableEvaluation) {
    const turnCard = prependTurnCard(Components.loadingSpinner('Retrieving context and generating answer...'));

    const { data, error } = await apiClient.query(question, includeSources, enableEvaluation);

    if (error) {
        turnCard.innerHTML = Components.errorAlert(error);
        showToast(error, 'error');
        return;
    }

    let html = Components.answerDisplay(data);

    if (includeSources && data.sources && data.sources.length > 0) {
        html += `
            <div class="sources-section">
                <div class="section-title">
                    <i class="bi bi-file-text me-1"></i>
                    Retrieved Sources (${data.sources.length})
                </div>
                ${Components.sourceAccordion(data.sources)}
            </div>
        `;
    }

    if (enableEvaluation && data.evaluation) {
        html += Components.evaluationDisplay(data.evaluation);
    }

    turnCard.innerHTML = html;
    initializeTooltips();
    scrollToElement(turnCard);
    showToast('Answer generated successfully', 'success');
}

/**
 * Handle semantic search only
 */
async function handleSearchQuery(question) {
    const turnCard = prependTurnCard(Components.loadingSpinner('Searching Qdrant vector index...'));

    const { data, error } = await apiClient.searchDocuments(question);

    if (error) {
        turnCard.innerHTML = Components.errorAlert(error);
        showToast(error, 'error');
        return;
    }

    turnCard.innerHTML = Components.searchResultsDisplay(data);
    scrollToElement(turnCard);
    showToast(`Found ${data.count || 0} matching chunks`, 'success');
}

/**
 * Handle streaming query
 */
async function handleStreamingQuery(question) {
    const streamId = `stream-${Date.now()}`;
    const turnCard = prependTurnCard(`
        <div class="answer-card">
            <div class="answer-header">
                <p class="question-text">
                    <i class="bi bi-broadcast me-2 text-info"></i>${escapeHtml(question)}
                </p>
                <div class="d-flex align-items-center gap-2">
                    <span class="badge bg-info text-dark stream-badge">
                        Streaming${Components.streamingIndicator()}
                    </span>
                    <button type="button" class="copy-btn js-copy-text" data-copy-target="answer">
                        <i class="bi bi-clipboard me-1"></i>Copy
                    </button>
                </div>
            </div>
            <div class="answer-text" id="${streamId}">${Components.streamingCursor()}</div>
        </div>
    `);

    const answerDiv = document.getElementById(streamId);
    let fullAnswer = '';

    const { error } = await apiClient.queryStream(question, (chunk) => {
        fullAnswer += chunk;
        answerDiv.innerHTML = escapeHtml(fullAnswer) + Components.streamingCursor();
    });

    if (error) {
        turnCard.innerHTML = Components.errorAlert(error);
        showToast(error, 'error');
        return;
    }

    answerDiv.innerHTML = escapeHtml(fullAnswer);
    const badge = turnCard.querySelector('.stream-badge');
    if (badge) {
        badge.className = 'badge bg-success';
        badge.textContent = 'Streamed';
    }
    showToast('Answer generated successfully', 'success');
}

/**
 * Initialize status tab
 */
function initializeStatusTab() {
    document.getElementById('refreshStatusBtn').addEventListener('click', refreshStatusInfo);
}

async function refreshStatusInfo() {
    const healthContent = document.getElementById('healthStatusContent');
    const readinessContent = document.getElementById('readinessStatusContent');
    const lastUpdated = document.getElementById('lastUpdated');
    const refreshBtn = document.getElementById('refreshStatusBtn');

    setButtonLoading(refreshBtn, true, 'Refreshing...');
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
            ${Components.statusItem('Qdrant Connection', qdrantStatus, qdrantBadge)}
            ${readinessData.collection_info ? Components.statusItem('Collection', readinessData.collection_info.name, 'bg-info text-dark') : ''}
            ${readinessData.collection_info ? Components.statusItem('Points Count', readinessData.collection_info.points_count.toString(), 'bg-primary') : ''}
        `;
    }

    lastUpdated.textContent = new Date().toLocaleTimeString();
    setButtonLoading(refreshBtn, false);
}

/**
 * Initialize collection info tab
 */
function initializeCollectionInfo() {
    document.getElementById('refreshInfoBtn').addEventListener('click', refreshCollectionInfo);
}

async function refreshCollectionInfo() {
    const content = document.getElementById('collectionInfoContent');
    const refreshBtn = document.getElementById('refreshInfoBtn');

    if (refreshBtn) {
        setButtonLoading(refreshBtn, true, 'Refreshing...');
    }

    content.innerHTML = `<div class="col-12">${Components.loadingSpinner()}</div>`;

    const { data, error } = await apiClient.getCollectionInfo();

    if (error) {
        content.innerHTML = `<div class="col-12">${Components.errorAlert(error)}</div>`;
    } else {
        const formattedStatus = data.status.charAt(0).toUpperCase() + data.status.slice(1);

        content.innerHTML = `
            <div class="col-md-4">
                ${Components.collectionStat(data.collection_name, 'Collection Name')}
            </div>
            <div class="col-md-4">
                ${Components.collectionStat(data.total_documents.toString(), 'Total Vectors')}
            </div>
            <div class="col-md-4">
                ${Components.collectionStat(formattedStatus, 'Index Status')}
            </div>
        `;

        document.getElementById('docCount').textContent = data.total_documents;
    }

    if (refreshBtn) {
        setButtonLoading(refreshBtn, false);
    }
}

/**
 * Initialize health check polling
 */
function initializeHealthCheck() {
    updateHealthIndicator();
    healthCheckInterval = setInterval(updateHealthIndicator, 30000);
}

async function updateHealthIndicator() {
    const healthStatus = document.getElementById('healthStatus');

    healthStatus.innerHTML = `
        <span class="status-dot checking"></span>
        <span class="fw-semibold">Checking...</span>
    `;

    const { data, error } = await apiClient.readinessCheck();

    if (error) {
        healthStatus.innerHTML = `
            <span class="status-dot unhealthy"></span>
            <span class="fw-semibold">Unhealthy</span>
        `;
    } else {
        const isHealthy = data.status === 'ready' && data.qdrant_connected;
        const statusClass = isHealthy ? 'healthy' : 'unhealthy';
        const statusText = isHealthy ? 'Live' : 'Degraded';

        healthStatus.innerHTML = `
            <span class="status-dot ${statusClass}"></span>
            <span class="fw-semibold">${statusText}</span>
        `;
    }
}

/**
 * Setup tab event listeners
 */
function setupTabListeners() {
    const tabs = document.querySelectorAll('[data-bs-toggle="tab"]');

    tabs.forEach(tab => {
        tab.addEventListener('shown.bs.tab', (e) => {
            const targetId = e.target.getAttribute('data-bs-target');

            document.getElementById('quickStepUpload')?.classList.toggle('active', targetId === '#documents');
            document.getElementById('quickStepAsk')?.classList.toggle('active', targetId === '#qa');

            if (targetId === '#status') {
                refreshStatusInfo();
            } else if (targetId === '#info') {
                refreshCollectionInfo();
            }
        });
    });
}

window.addEventListener('beforeunload', () => {
    if (healthCheckInterval) {
        clearInterval(healthCheckInterval);
    }
});
