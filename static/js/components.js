/**
 * UI Component Templates for RAG Q&A System
 */

const Components = {
    /**
     * Create source accordion HTML with unique IDs per query turn
     * @param {Array} sources - Array of source documents
     * @returns {string} Accordion HTML
     */
    sourceAccordion(sources) {
        if (!sources || sources.length === 0) {
            return '<div class="empty-state py-3"><p class="text-muted-theme small mb-0">No sources available</p></div>';
        }

        const uid = `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        const accordionItems = sources.map((source, index) => {
            const sourceTitle = source.metadata?.source || source.metadata?.filename || 'Uploaded Document';
            const page = source.metadata?.page !== undefined ? ` · Page ${source.metadata.page}` : '';
            const scoreBadge = source.relevance_score !== undefined
                ? `<span class="badge bg-info text-dark ms-auto me-2">${(source.relevance_score * 100).toFixed(1)}% match</span>`
                : '';

            const metadata = Object.entries(source.metadata || {})
                .filter(([key]) => key !== 'source' && key !== 'filename')
                .map(([key, value]) => `<span class="badge bg-secondary me-1">${escapeHtml(key)}: ${escapeHtml(String(value))}</span>`)
                .join('');

            return `
                <div class="accordion-item">
                    <h2 class="accordion-header" id="${uid}-h-${index}">
                        <button class="accordion-button ${index !== 0 ? 'collapsed' : ''}"
                                type="button"
                                data-bs-toggle="collapse"
                                data-bs-target="#${uid}-c-${index}"
                                aria-expanded="${index === 0 ? 'true' : 'false'}"
                                aria-controls="${uid}-c-${index}">
                            <i class="bi bi-file-earmark-text me-2 text-info"></i>
                            <span>${escapeHtml(sourceTitle)}${escapeHtml(page)}</span>
                            ${scoreBadge}
                        </button>
                    </h2>
                    <div id="${uid}-c-${index}"
                         class="accordion-collapse collapse ${index === 0 ? 'show' : ''}"
                         aria-labelledby="${uid}-h-${index}"
                         data-bs-parent="#${uid}">
                        <div class="accordion-body">
                            <pre class="source-content">${escapeHtml(source.content)}</pre>
                            <div class="source-metadata">
                                <div>${metadata}</div>
                                <button type="button" class="copy-btn js-copy-text" data-copy-target="prev-pre">
                                    <i class="bi bi-clipboard me-1"></i>Copy excerpt
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="accordion" id="${uid}">
                ${accordionItems}
            </div>
        `;
    },

    /**
     * Create evaluation display HTML with visual progress gauges
     * @param {Object} evaluation - Evaluation scores
     * @returns {string} Evaluation HTML
     */
    evaluationDisplay(evaluation) {
        if (!evaluation) return '';

        if (evaluation.error) {
            return `
                <div class="evaluation-section">
                    <div class="alert alert-warning mb-0" role="alert">
                        <i class="bi bi-exclamation-triangle me-2"></i>
                        <strong>Evaluation notice:</strong> ${escapeHtml(evaluation.error)}
                    </div>
                </div>
            `;
        }

        const evalTime = evaluation.evaluation_time_ms;

        return `
            <div class="evaluation-section">
                <div class="evaluation-card">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <div class="card-title mb-0">
                            <i class="bi bi-bar-chart-fill text-info me-2"></i>
                            RAGAS Quality Metrics
                        </div>
                        ${evalTime ? `<span class="text-muted-theme small">Evaluated in ${formatProcessingTime(evalTime)}</span>` : ''}
                    </div>
                    <div class="row g-3 mt-1">
                        <div class="col-md-6">
                            ${this.metricBadge('Faithfulness', evaluation.faithfulness, 'Measures how factually consistent the answer is with the retrieved source chunks')}
                        </div>
                        <div class="col-md-6">
                            ${this.metricBadge('Answer Relevancy', evaluation.answer_relevancy, 'Measures how directly the answer addresses your question')}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Create metric gauge HTML
     * @param {string} label - Metric label
     * @param {number|null} score - Metric score (0-1)
     * @param {string} tooltip - Tooltip text
     * @returns {string} Metric gauge HTML
     */
    metricBadge(label, score, tooltip) {
        if (score === null || score === undefined || Number.isNaN(score)) {
            return `
                <div class="metric-gauge" data-bs-toggle="tooltip" data-bs-placement="top" title="${escapeHtml(tooltip)}">
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold">${escapeHtml(label)} <i class="bi bi-info-circle ms-1 text-muted-theme"></i></span>
                        <span class="badge bg-secondary">N/A</span>
                    </div>
                    <div class="progress">
                        <div class="progress-bar bg-secondary" style="width: 0%"></div>
                    </div>
                </div>
            `;
        }

        const color = getScoreColor(score);
        const pct = Math.max(0, Math.min(100, Math.round(score * 100)));

        return `
            <div class="metric-gauge" data-bs-toggle="tooltip" data-bs-placement="top" title="${escapeHtml(tooltip)}">
                <div class="d-flex justify-content-between align-items-center">
                    <span class="small fw-semibold">${escapeHtml(label)} <i class="bi bi-info-circle ms-1 text-muted-theme"></i></span>
                    <span class="badge bg-${color}">${score.toFixed(3)} (${pct}%)</span>
                </div>
                <div class="progress">
                    <div class="progress-bar bg-${color}" role="progressbar" style="width: ${pct}%" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"></div>
                </div>
            </div>
        `;
    },

    /**
     * Create loading spinner HTML
     * @param {string} message - Loading message
     * @returns {string} Spinner HTML
     */
    loadingSpinner(message = 'Loading...') {
        return `
            <div class="text-center py-4">
                <div class="spinner-border text-info" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <div class="mt-2 text-muted-theme small">${escapeHtml(message)}</div>
            </div>
        `;
    },

    /**
     * Create empty state HTML
     * @param {string} message - Empty state message
     * @param {string} icon - Bootstrap icon class
     * @returns {string} Empty state HTML
     */
    emptyState(message, icon = 'inbox') {
        return `
            <div class="text-center py-4 text-muted-theme">
                <i class="bi bi-${escapeHtml(icon)} fs-2 d-block mb-2"></i>
                <p class="mb-0">${escapeHtml(message)}</p>
            </div>
        `;
    },

    /**
     * Create upload result HTML
     * @param {Object} result - Upload result data
     * @returns {string} Result HTML
     */
    uploadResult(result) {
        return `
            <div class="upload-result">
                <div class="result-title">
                    <i class="bi bi-check-circle-fill text-success me-2"></i>
                    Indexed in Qdrant Cloud
                </div>
                <div class="result-details">
                    <span class="badge bg-primary"><i class="bi bi-file-earmark me-1"></i>${escapeHtml(result.filename)}</span>
                    <span class="badge bg-info text-dark"><i class="bi bi-grid me-1"></i>${result.chunks_created} chunks</span>
                    <span class="badge bg-secondary"><i class="bi bi-fingerprint me-1"></i>${result.document_ids?.length || 0} vectors</span>
                </div>
            </div>
        `;
    },

    /**
     * Create status item HTML
     * @param {string} label - Status label
     * @param {string} value - Status value
     * @param {string} badgeClass - Badge color class
     * @returns {string} Status item HTML
     */
    statusItem(label, value, badgeClass = 'bg-secondary') {
        return `
            <div class="status-item">
                <span class="status-label">${escapeHtml(label)}</span>
                <span class="badge ${badgeClass}">${escapeHtml(value)}</span>
            </div>
        `;
    },

    /**
     * Create collection stat card HTML
     * @param {string} value - Stat value
     * @param {string} label - Stat label
     * @returns {string} Stat card HTML
     */
    collectionStat(value, label) {
        return `
            <div class="collection-stat">
                <div class="stat-value">${escapeHtml(value)}</div>
                <div class="stat-label">${escapeHtml(label)}</div>
            </div>
        `;
    },

    /**
     * Create streaming indicator HTML
     * @returns {string} Streaming indicator HTML
     */
    streamingIndicator() {
        return `<span class="streaming-indicator"></span>`;
    },

    /**
     * Create cursor for streaming text
     * @returns {string} Cursor HTML
     */
    streamingCursor() {
        return `<span class="streaming-cursor"></span>`;
    },

    /**
     * Create answer display HTML
     * @param {Object} queryResult - Query result object
     * @returns {string} Answer display HTML
     */
    answerDisplay(queryResult) {
        const processingTimeHtml = queryResult.processing_time_ms
            ? `<span class="badge bg-secondary">
                    <i class="bi bi-lightning-charge me-1"></i>
                    ${formatProcessingTime(queryResult.processing_time_ms)}
               </span>`
            : '';

        return `
            <div class="answer-card">
                <div class="answer-header">
                    <p class="question-text">
                        <i class="bi bi-chat-right-quote me-2 text-info"></i>${escapeHtml(queryResult.question)}
                    </p>
                    <div class="d-flex align-items-center gap-2">
                        ${processingTimeHtml}
                        <button type="button" class="copy-btn js-copy-text" data-copy-target="answer">
                            <i class="bi bi-clipboard me-1"></i>Copy
                        </button>
                    </div>
                </div>
                <div class="answer-text">${escapeHtml(queryResult.answer)}</div>
            </div>
        `;
    },

    /**
     * Create search-only results HTML
     * @param {Object} searchData - Search response from /query/search
     * @returns {string} Search results HTML
     */
    searchResultsDisplay(searchData) {
        const results = searchData.results || [];
        return `
            <div class="answer-card">
                <div class="answer-header">
                    <p class="question-text">
                        <i class="bi bi-search me-2 text-info"></i>Semantic Search: ${escapeHtml(searchData.query)}
                    </p>
                    <span class="badge bg-info text-dark">${searchData.count || results.length} matches</span>
                </div>
                ${results.length > 0
                    ? this.sourceAccordion(results)
                    : this.emptyState('No matching chunks found in the vector collection.', 'search')}
            </div>
        `;
    },

    /**
     * Create error alert HTML
     * @param {string} error - Error message
     * @returns {string} Error alert HTML
     */
    errorAlert(error) {
        return `
            <div class="alert alert-danger alert-dismissible fade show" role="alert">
                <i class="bi bi-exclamation-triangle me-2"></i>
                <strong>Error:</strong> ${escapeHtml(error)}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    },

    /**
     * Create success alert HTML
     * @param {string} message - Success message
     * @returns {string} Success alert HTML
     */
    successAlert(message) {
        return `
            <div class="alert alert-success alert-dismissible fade show" role="alert">
                <i class="bi bi-check-circle me-2"></i>
                ${escapeHtml(message)}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    }
};

window.Components = Components;
