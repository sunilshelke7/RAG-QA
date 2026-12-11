/**
 * UI Component Templates for RAG Q&A System
 */

const Components = {
    /**
     * Safely render lightweight markdown (after HTML escaping)
     * @param {string} rawText - Model output text
     * @returns {string} Safe HTML string
     */
    formatMarkdown(rawText) {
        if (!rawText) return '';
        let text = escapeHtml(rawText);

        // Fenced code blocks
        text = text.replace(/```([\w-]*)\n?([\s\S]*?)```/g, (_, _lang, code) => {
            return `<pre><code>${code.trim()}</code></pre>`;
        });

        // Inline code
        text = text.replace(/`([^`\n]+)`/g, '<code>$1</code>');

        // Bold
        text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

        // Headings
        text = text.replace(/^### (.+)$/gm, '<h6 class="fw-bold mt-3 mb-1">$1</h6>');
        text = text.replace(/^## (.+)$/gm, '<h5 class="fw-bold mt-3 mb-1">$1</h5>');

        // Bullet lists (group consecutive lines starting with - or *)
        text = text.replace(/(?:^(?:- |\* ).+(?:\n|$))+/gm, (block) => {
            const items = block
                .trim()
                .split('\n')
                .map((line) => `<li>${line.replace(/^(?:- |\* )/, '')}</li>`)
                .join('');
            return `<ul class="ps-3 my-2">${items}</ul>`;
        });

        // Numbered lists
        text = text.replace(/(?:^\d+\. .+(?:\n|$))+/gm, (block) => {
            const items = block
                .trim()
                .split('\n')
                .map((line) => `<li>${line.replace(/^\d+\. /, '')}</li>`)
                .join('');
            return `<ol class="ps-3 my-2">${items}</ol>`;
        });

        // Paragraphs for remaining double newlines
        const parts = text.split(/\n{2,}/);
        return parts
            .map((part) => {
                const trimmed = part.trim();
                if (!trimmed) return '';
                if (/^<(pre|ul|ol|h5|h6)/.test(trimmed)) return trimmed;
                return `<p class="mb-2">${trimmed.replace(/\n/g, '<br>')}</p>`;
            })
            .join('');
    },

    /**
     * Thinking shimmer skeleton
     * @param {string} label - Status label
     * @returns {string} Skeleton HTML
     */
    thinkingSkeleton(label = 'Retrieving relevant context...') {
        return `
            <div class="ai-card-header">
                <span class="ai-role-label"><i class="bi bi-stars me-1"></i>${escapeHtml(label)}</span>
            </div>
            <div class="skeleton-stack">
                <div class="skeleton-line" style="width: 92%"></div>
                <div class="skeleton-line" style="width: 78%"></div>
                <div class="skeleton-line" style="width: 60%"></div>
            </div>
        `;
    },

    /**
     * Source citation pills + collapsible accordion
     * @param {Array} sources - Source documents
     * @returns {string} Sources HTML
     */
    sourcesPanel(sources) {
        if (!sources || sources.length === 0) return '';

        const uid = `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        const pills = sources.map((source, index) => {
            const title = source.metadata?.source || source.metadata?.filename || `Source ${index + 1}`;
            const shortTitle = title.split(/[/\\]/).pop();
            const page = source.metadata?.page !== undefined ? ` · p.${source.metadata.page}` : '';
            const score = source.relevance_score !== undefined
                ? ` (${(source.relevance_score * 100).toFixed(0)}%)`
                : '';

            return `
                <button type="button"
                        class="citation-pill js-open-citation"
                        data-target="#${uid}-c-${index}">
                    <span class="citation-idx">${index + 1}</span>
                    <span>${escapeHtml(truncateText(shortTitle, 26))}${escapeHtml(page)}${escapeHtml(score)}</span>
                </button>
            `;
        }).join('');

        const items = sources.map((source, index) => {
            const title = source.metadata?.source || source.metadata?.filename || 'Uploaded Document';
            const shortTitle = title.split(/[/\\]/).pop();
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
                        <button class="accordion-button collapsed"
                                type="button"
                                data-bs-toggle="collapse"
                                data-bs-target="#${uid}-c-${index}"
                                aria-expanded="false"
                                aria-controls="${uid}-c-${index}">
                            <span class="citation-idx me-2">${index + 1}</span>
                            <span>${escapeHtml(shortTitle)}${escapeHtml(page)}</span>
                            ${scoreBadge}
                        </button>
                    </h2>
                    <div id="${uid}-c-${index}"
                         class="accordion-collapse collapse"
                         aria-labelledby="${uid}-h-${index}"
                         data-bs-parent="#${uid}">
                        <div class="accordion-body">
                            <pre class="source-content">${escapeHtml(source.content)}</pre>
                            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-2">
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
            <div class="citation-pills">
                ${pills}
            </div>
            <div class="sources-drawer">
                <div class="accordion" id="${uid}">
                    ${items}
                </div>
            </div>
        `;
    },

    /**
     * Render RAGAS quality gauges
     * @param {Object} evaluation - Evaluation scores
     * @returns {string} HTML
     */
    evaluationDisplay(evaluation) {
        if (!evaluation) return '';

        if (evaluation.error) {
            return `
                <div class="alert alert-warning mt-3 mb-0 py-2 small" role="alert">
                    <i class="bi bi-exclamation-triangle me-2"></i>
                    <strong>Evaluation notice:</strong> ${escapeHtml(evaluation.error)}
                </div>
            `;
        }

        const evalTime = evaluation.evaluation_time_ms;

        return `
            <div class="evaluation-card">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="small fw-bold"><i class="bi bi-bar-chart-fill text-info me-1"></i> RAGAS Quality Metrics</span>
                    ${evalTime ? `<span class="text-muted-xs">${formatProcessingTime(evalTime)}</span>` : ''}
                </div>
                <div class="row g-2">
                    <div class="col-sm-6">
                        ${this.metricBadge('Faithfulness', evaluation.faithfulness, 'Factual consistency with retrieved context')}
                    </div>
                    <div class="col-sm-6">
                        ${this.metricBadge('Answer Relevancy', evaluation.answer_relevancy, 'How directly the answer addresses the question')}
                    </div>
                </div>
            </div>
        `;
    },

    metricBadge(label, score, tooltip) {
        if (score === null || score === undefined || Number.isNaN(score)) {
            return `
                <div class="metric-gauge" data-bs-toggle="tooltip" title="${escapeHtml(tooltip)}">
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="text-muted-xs fw-semibold">${escapeHtml(label)}</span>
                        <span class="badge bg-secondary">N/A</span>
                    </div>
                    <div class="progress"><div class="progress-bar bg-secondary" style="width: 0%"></div></div>
                </div>
            `;
        }

        const color = getScoreColor(score);
        const pct = Math.max(0, Math.min(100, Math.round(score * 100)));

        return `
            <div class="metric-gauge" data-bs-toggle="tooltip" title="${escapeHtml(tooltip)}">
                <div class="d-flex justify-content-between align-items-center">
                    <span class="text-muted-xs fw-semibold">${escapeHtml(label)}</span>
                    <span class="badge bg-${color}">${score.toFixed(2)} (${pct}%)</span>
                </div>
                <div class="progress">
                    <div class="progress-bar bg-${color}" style="width: ${pct}%"></div>
                </div>
            </div>
        `;
    },

    /**
     * Render completed assistant answer card
     * @param {Object} queryResult - Response from /query
     * @returns {string} Card inner HTML
     */
    answerCard(queryResult) {
        const latency = queryResult.processing_time_ms
            ? `<span class="text-muted-xs"><i class="bi bi-lightning-charge text-info"></i> ${formatProcessingTime(queryResult.processing_time_ms)}</span>`
            : '';

        return `
            <div class="ai-card-header">
                <span class="ai-role-label"><i class="bi bi-stars me-1"></i>Assistant</span>
                <div class="d-flex align-items-center gap-2">
                    ${latency}
                    <button type="button" class="copy-btn js-copy-text" data-copy-target="answer" data-raw-text="${escapeHtml(queryResult.answer)}">
                        <i class="bi bi-clipboard me-1"></i>Copy
                    </button>
                </div>
            </div>
            <div class="answer-markdown">${this.formatMarkdown(queryResult.answer)}</div>
            ${this.sourcesPanel(queryResult.sources)}
            ${this.evaluationDisplay(queryResult.evaluation)}
        `;
    },

    /**
     * Render semantic search card
     * @param {Object} searchData - Response from /query/search
     * @returns {string} Card inner HTML
     */
    searchCard(searchData) {
        const results = searchData.results || [];
        return `
            <div class="ai-card-header">
                <span class="ai-role-label"><i class="bi bi-search me-1"></i>Vector Search Results</span>
                <span class="badge bg-info text-dark">${searchData.count || results.length} matches</span>
            </div>
            ${results.length > 0
                ? this.sourcesPanel(results)
                : '<div class="text-muted-xs py-2">No matching chunks found in the Qdrant collection.</div>'}
        `;
    },

    uploadResult(result) {
        return `
            <div class="upload-result">
                <div class="fw-semibold text-success mb-1">
                    <i class="bi bi-check-circle-fill me-1"></i>Indexed in Qdrant
                </div>
                <div class="d-flex flex-wrap gap-1">
                    <span class="badge bg-primary text-truncate" style="max-width: 170px;">${escapeHtml(result.filename)}</span>
                    <span class="badge bg-info text-dark">${result.chunks_created} chunks</span>
                </div>
            </div>
        `;
    },

    statusItem(label, value, badgeClass = 'bg-secondary') {
        return `
            <div class="status-item">
                <span class="status-label">${escapeHtml(label)}</span>
                <span class="badge ${badgeClass}">${escapeHtml(value)}</span>
            </div>
        `;
    },

    loadingSpinner(message = 'Loading...') {
        return `
            <div class="text-center py-3">
                <div class="spinner-border spinner-border-sm text-info" role="status"></div>
                <span class="ms-2 text-muted-xs">${escapeHtml(message)}</span>
            </div>
        `;
    },

    streamingCursor() {
        return `<span class="streaming-cursor"></span>`;
    },

    errorAlert(error) {
        return `
            <div class="alert alert-danger alert-dismissible fade show mb-0 small" role="alert">
                <i class="bi bi-exclamation-triangle me-1"></i>
                <strong>Error:</strong> ${escapeHtml(error)}
                <button type="button" class="btn-close btn-close-sm" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    }
};

window.Components = Components;
