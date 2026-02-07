const { Plugin, ItemView, WorkspaceLeaf, TFile, MarkdownRenderer, PluginSettingTab, Setting, Modal } = require('obsidian');
const fs = require('fs');
const path = require('path');

// Locale loader - now reads from data.json embedded locales
async function loadLocale(plugin, localeId) {
    try {
        // Load from embedded locales in settings/data.json
        if (plugin.settings && plugin.settings.locales && plugin.settings.locales[localeId]) {
            return plugin.settings.locales[localeId];
        }

        // Fallback to de-daoist if locale not found
        if (localeId !== 'de-daoist' && plugin.settings && plugin.settings.locales && plugin.settings.locales['de-daoist']) {
            return plugin.settings.locales['de-daoist'];
        }

        console.error(`Locale ${localeId} not found in settings`);
        return null;
    } catch (error) {
        console.error(`Failed to load locale ${localeId}:`, error);
        return null;
    }
}

// Quote loader
async function loadRandomQuote(plugin) {
    try {
        const quotesPath = path.join(plugin.manifest.dir, 'quotes.json');
        const quotesData = await plugin.app.vault.adapter.read(quotesPath);
        const quotes = JSON.parse(quotesData);

        if (quotes.quotes && quotes.quotes.length > 0) {
            const randomIndex = Math.floor(Math.random() * quotes.quotes.length);
            return quotes.quotes[randomIndex];
        }
        return null;
    } catch (error) {
        console.error('Failed to load quotes:', error);
        return null;
    }
}

// Available locales
const AVAILABLE_LOCALES = {
    'de-daoist': 'Deutsch - Daoistische Gamification',
    'de-neutral': 'Deutsch - Neutral (LYT-Fokus)',
    'en-daoist': 'English - Daoist Gamification',
    'en-neutral': 'English - Neutral (LYT Focus)'
};

// LANGUAGES object removed - now using external locale files in locales/ directory


const DEFAULT_SETTINGS = {
    autoRefresh: true,
    refreshInterval: 5,
    excludedFolders: ["Templates", "Daily Notes", "Attachments"],
    linkCountingMethod: "instances",
    locale: "de-daoist",

    // Point Multipliers
    notePoints: 1,
    linkPoints: 3,
    mocPoints: 10,
    synthesisPoints: 25,
    coverageMultiplier: 2,

    // Consistency Weights
    days30Weight: 3,
    days90Weight: 2,
    days365Weight: 1,
    consistencyMaxPossible: 635,
    consistencyBonus: 0.5,

    // Energy Multipliers
    confucianMocMultiplier: 25,
    confucianNoteMultiplier: 0.5,
    daoistLinkMultiplier: 2,
    daoistNoteMultiplier: 0.3,
    buddhistSynthesisMultiplier: 30,
    buddhistNoteMultiplier: 0.2,

    // LYT Archetypes
    showLYTArchetypes: true,
    lytInnerGuideFolders: [],
    lytSynthesizerFolders: [],
    lytProducerFolders: [],
    lytCreativeFolders: []
};

class GoldweaverView extends ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
        this.lang = null;
    }

    getViewType() {
        return 'goldweaver-view';
    }

    getDisplayText() {
        return 'Goldweaver';
    }

    getIcon() {
        return 'star';
    }

    async onOpen() {
        this.containerEl.children[1].empty();
        this.containerEl.children[1].addClass('goldweaver-container');
        await this.loadLanguage();
        await this.renderDashboard();
    }

    async loadLanguage() {
        this.lang = await loadLocale(this.plugin, this.plugin.settings.locale);
    }

    async refresh() {
        await this.loadLanguage();
        await this.renderDashboard();
    }

    async renderDashboard() {
        const container = this.containerEl.children[1];
        container.empty();

        try {
            const stats = await this.calculateStats();
            await this.renderHeader(container, stats);
            await this.renderCultivation(container);
            this.renderProgress(container, stats);
            this.renderPoints(container, stats);
            this.renderNetworkAnalysis(container, stats);
            this.renderConsistency(container, stats);
            this.renderEnergy(container, stats);
            this.renderQuests(container, stats);
            this.renderLYTArchetypes(container, stats);
        } catch (error) {
            container.createEl('p', { text: `Error: ${error.message}` });
        }
    }

    async calculateStats() {
        // Handle both array and legacy string format
        const excludedFolders = Array.isArray(this.plugin.settings.excludedFolders)
            ? this.plugin.settings.excludedFolders
            : this.plugin.settings.excludedFolders.split(',').map(f => f.trim()).filter(f => f);

        const allFiles = this.app.vault.getMarkdownFiles();
        const files = allFiles.filter(file => {
            return !excludedFolders.some(folder => file.path.includes(folder));
        });
        
        const totalNotes = files.length;
        
        let totalLinkInstances = 0;
        let uniqueLinks = new Set();
        let notesWithOutgoingLinks = 0;
        const incomingLinksMap = new Map();

        files.forEach(file => {
            incomingLinksMap.set(file.basename, new Set());
        });

        for (const file of files) {
            try {
                // Use MetadataCache instead of regex for accurate link counting
                const cache = this.app.metadataCache.getFileCache(file);
                const links = cache?.links || [];

                totalLinkInstances += links.length;

                if (links.length > 0) {
                    notesWithOutgoingLinks++;
                }

                links.forEach(link => {
                    const cleanLink = link.link.split('#')[0].trim();
                    if (cleanLink && !cleanLink.startsWith('http')) {
                        uniqueLinks.add(cleanLink);

                        if (incomingLinksMap.has(cleanLink)) {
                            incomingLinksMap.get(cleanLink).add(file.basename);
                        }
                    }
                });
            } catch (e) {
                console.log(`Skipping ${file.name}: ${e.message}`);
            }
        }

        let notesWithIncomingLinksCount = 0;
        let orphanedNotes = 0;

        incomingLinksMap.forEach((incomingLinks, noteName) => {
            if (incomingLinks.size > 0) {
                notesWithIncomingLinksCount++;
            } else {
                const noteExists = files.some(file => file.basename === noteName);
                if (noteExists) {
                    orphanedNotes++;
                }
            }
        });

        const coverageRatio = totalNotes > 0 ? (notesWithIncomingLinksCount / totalNotes) * 100 : 0;

        const linkCount = this.plugin.settings.linkCountingMethod === "unique" 
            ? uniqueLinks.size 
            : totalLinkInstances;

        const mocs = files.filter(file => {
            const cache = this.app.metadataCache.getFileCache(file);
            return cache?.frontmatter?.tags?.includes('MOC') || 
                   file.name.includes('MOC') ||
                   (cache?.frontmatter && cache.frontmatter.type === 'MOC');
        }).length;

        const synthesen = files.filter(file => {
            const cache = this.app.metadataCache.getFileCache(file);
            return cache?.frontmatter?.tags?.includes('Synthese') || 
                   file.name.includes('Synthese') ||
                   (cache?.frontmatter && cache.frontmatter.type === 'Synthese');
        }).length;

        const consistency = this.calculateConsistency(files);
        
        const baseShenPoints = Math.round((totalNotes * this.plugin.settings.notePoints) +
                              (linkCount * this.plugin.settings.linkPoints) +
                              (mocs * this.plugin.settings.mocPoints) +
                              (synthesen * this.plugin.settings.synthesisPoints) +
                              (coverageRatio * this.plugin.settings.coverageMultiplier));

        const finalShenPoints = Math.round(baseShenPoints * consistency.multiplier);

        const levelThresholds = [500, 1500, 3500, 7500, 15000, 30000, 60000, 120000, 240000, 480000];
        let currentLevel = 1;
        let nextLevelProgress = 0;

        for (let i = 0; i < levelThresholds.length; i++) {
            if (finalShenPoints >= levelThresholds[i]) {
                currentLevel = i + 1;
                if (i < levelThresholds.length - 1) {
                    nextLevelProgress = ((finalShenPoints - levelThresholds[i]) / (levelThresholds[i + 1] - levelThresholds[i])) * 100;
                }
            }
        }

        const rankTitles = this.lang.rankTitles;

        const energyBalance = {
            konfuzianisch: (mocs * this.plugin.settings.confucianMocMultiplier) + (totalNotes * this.plugin.settings.confucianNoteMultiplier),
            daoistisch: (linkCount * this.plugin.settings.daoistLinkMultiplier) + (totalNotes * this.plugin.settings.daoistNoteMultiplier),
            buddhistisch: (synthesen * this.plugin.settings.buddhistSynthesisMultiplier) + (totalNotes * this.plugin.settings.buddhistNoteMultiplier)
        };

        const lytArchetypes = this.calculateLYTArchetypes(files);

        return {
            totalNotes,
            totalLinkInstances,
            uniqueLinks: uniqueLinks.size,
            linkCount,
            notesWithOutgoingLinks,
            notesWithIncomingLinks: notesWithIncomingLinksCount,
            coverageRatio,
            orphanedNotes,
            mocs,
            synthesen,
            consistency,
            baseShenPoints,
            finalShenPoints,
            currentLevel,
            nextLevelProgress,
            rankTitles,
            energyBalance,
            lytArchetypes
        };
    }

    calculateConsistency(files) {
        const today = new Date();
        const period30 = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        const period90 = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);
        const period365 = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);

        const days30 = new Set();
        const days90 = new Set();
        const days365 = new Set();

        files.forEach(file => {
            const created = new Date(file.stat.ctime);
            const modified = new Date(file.stat.mtime);
            
            [created, modified].forEach(date => {
                const dayKey = date.toISOString().split('T')[0];
                if (date >= period30) days30.add(dayKey);
                if (date >= period90) days90.add(dayKey);
                if (date >= period365) days365.add(dayKey);
            });
        });

        const weightedActivity = (days30.size * this.plugin.settings.days30Weight) +
                                 (days90.size * this.plugin.settings.days90Weight) +
                                 (days365.size * this.plugin.settings.days365Weight);
        const maxPossible = this.plugin.settings.consistencyMaxPossible;
        const multiplier = 1.0 + (weightedActivity / maxPossible) * this.plugin.settings.consistencyBonus;

        return {
            days30: days30.size,
            days90: days90.size,
            days365: days365.size,
            multiplier: multiplier
        };
    }

    calculateLYTArchetypes(files) {
        const archetypes = {
            innerGuide: { total: 0, count: 0, folderCount: 0 },
            synthesizer: { total: 0, count: 0, folderCount: 0 },
            producer: { total: 0, count: 0, folderCount: 0 },
            creative: { total: 0, count: 0, folderCount: 0 }
        };

        // Parse folder settings (now arrays)
        const folderMappings = {
            innerGuide: Array.isArray(this.plugin.settings.lytInnerGuideFolders) ?
                       this.plugin.settings.lytInnerGuideFolders : [],
            synthesizer: Array.isArray(this.plugin.settings.lytSynthesizerFolders) ?
                        this.plugin.settings.lytSynthesizerFolders : [],
            producer: Array.isArray(this.plugin.settings.lytProducerFolders) ?
                     this.plugin.settings.lytProducerFolders : [],
            creative: Array.isArray(this.plugin.settings.lytCreativeFolders) ?
                     this.plugin.settings.lytCreativeFolders : []
        };

        files.forEach(file => {
            // Check folder-based detection (counts notes as 5 points each)
            Object.keys(folderMappings).forEach(archetype => {
                const folders = folderMappings[archetype];
                if (folders.length > 0) {
                    const isInFolder = folders.some(folder => file.path.includes(folder));
                    if (isInFolder) {
                        archetypes[archetype].total += 5;
                        archetypes[archetype].folderCount++;
                    }
                }
            });

            // Check frontmatter-based ratings (overrides folder-based if present)
            const cache = this.app.metadataCache.getFileCache(file);
            if (cache?.frontmatter) {
                const fm = cache.frontmatter;

                if (fm.lyt_inner_guide && fm.lyt_inner_guide > 0) {
                    archetypes.innerGuide.total += fm.lyt_inner_guide;
                    archetypes.innerGuide.count++;
                }

                if (fm.lyt_synthesizer && fm.lyt_synthesizer > 0) {
                    archetypes.synthesizer.total += fm.lyt_synthesizer;
                    archetypes.synthesizer.count++;
                }

                if (fm.lyt_producer && fm.lyt_producer > 0) {
                    archetypes.producer.total += fm.lyt_producer;
                    archetypes.producer.count++;
                }

                if (fm.lyt_creative && fm.lyt_creative > 0) {
                    archetypes.creative.total += fm.lyt_creative;
                    archetypes.creative.count++;
                }
            }
        });

        // Calculate averages and totals
        const result = {};
        Object.keys(archetypes).forEach(key => {
            const data = archetypes[key];
            const totalCount = data.count + data.folderCount;
            result[key] = {
                total: data.total,
                count: data.count,
                folderCount: data.folderCount,
                totalCount: totalCount,
                average: totalCount > 0 ? (data.total / totalCount) : 0
            };
        });

        const totalRatedNotes = Math.max(
            archetypes.innerGuide.count + archetypes.innerGuide.folderCount,
            archetypes.synthesizer.count + archetypes.synthesizer.folderCount,
            archetypes.producer.count + archetypes.producer.folderCount,
            archetypes.creative.count + archetypes.creative.folderCount
        );

        result.totalRated = totalRatedNotes;

        return result;
    }

    // ═══════════════════════════════════════════════════════════
    // CULTIVATION SYSTEM
    // ═══════════════════════════════════════════════════════════

    calculateCultivationXP(file) {
        const content = this.app.vault.cachedRead(file);
        return content.then(text => {
            let xp = 0;
            const details = [];

            // 1. UMFANG (max 20 XP)
            const words = text.split(/\s+/).filter(w => w.length > 0).length;
            if (words > 50) { xp += 5; details.push(`📝 Basis-Umfang (${words} Wörter): +5`); }
            if (words > 200) { xp += 5; details.push(`📝 Guter Umfang: +5`); }
            if (words > 500) { xp += 5; details.push(`📝 Ausführlich: +5`); }
            if (words > 1000) { xp += 5; details.push(`📝 Meisterwerk: +5`); }

            // 2. VERNETZUNG (max 30 XP)
            const cache = this.app.metadataCache.getFileCache(file);
            const links = cache?.links || [];
            const linkXP = Math.min(links.length * 3, 30);
            if (linkXP > 0) {
                xp += linkXP;
                details.push(`🔗 Vernetzung (${links.length} Links): +${linkXP}`);
            }

            // 3. EIGENER CONTENT vs FREMDER CONTENT (max 30 XP)
            // Basis-XP abhängig von Wortanzahl
            let baseContentXP = 0;
            if (words >= 50 && words < 200) baseContentXP = 10;
            else if (words >= 200 && words < 500) baseContentXP = 20;
            else if (words >= 500) baseContentXP = 30;

            // Fremdcontent als Malus-Faktor berechnen
            let ownRatio = 1.0; // Default: 100% eigener Content
            if (baseContentXP > 0) {
                const totalLength = text.length;
                const foreignRegex = /%%\s*START_FOREIGN[^\n]*%%([\s\S]*?)%%\s*END_FOREIGN\s*%%/g;
                const foreignBlocks = text.match(foreignRegex) || [];

                let foreignLength = 0;
                foreignBlocks.forEach(block => {
                    const cleanContent = block
                        .replace(/%%\s*START_FOREIGN[^\n]*%%/g, '')
                        .replace(/%%\s*END_FOREIGN\s*%%/g, '')
                        .trim();
                    foreignLength += cleanContent.length;
                });

                const foreignRatio = totalLength > 0 ? foreignLength / totalLength : 0;
                ownRatio = 1 - foreignRatio;
                const finalContentXP = Math.round(baseContentXP * ownRatio);

                xp += finalContentXP;
                details.push(`✍️ Eigener Content (${Math.round(ownRatio * 100)}%, Basis: ${baseContentXP}): +${finalContentXP}`);

                if (foreignLength > 0) {
                    details.push(`   └─ Fremder Content Malus: -${Math.round(foreignRatio * 100)}% (${foreignLength} Zeichen)`);
                }
            }

            // 4. STRUKTUR (max 20 XP)
            let structureXP = 0;
            if (text.match(/^#{2,}/m)) { structureXP += 5; } // Überschriften
            if (cache?.tags && cache.tags.length > 0) { structureXP += 5; } // Tags
            if (cache?.frontmatter) { structureXP += 5; } // Frontmatter
            if (text.match(/^[-*+] |^\d+\. /m)) { structureXP += 5; } // Listen
            if (structureXP > 0) {
                xp += structureXP;
                details.push(`🏗️ Struktur: +${structureXP}`);
            }

            // 5. ALTER BONUS (10 XP)
            // Priorität: Frontmatter "created" Property (verlässlich beim Kopieren)
            // Fallback: Filesystem ctime
            let createdDate = null;
            const createdProperty = cache?.frontmatter?.created;

            if (createdProperty) {
                // Try parsing frontmatter created (could be YYYY-MM-DD or ISO timestamp)
                const parsed = new Date(createdProperty);
                if (!isNaN(parsed.getTime())) {
                    createdDate = parsed.getTime();
                }
            }

            // Fallback to filesystem date
            if (!createdDate) {
                createdDate = file.stat.ctime;
            }

            const now = Date.now();
            const daysSinceCreation = (now - createdDate) / (1000 * 60 * 60 * 24);
            if (daysSinceCreation > 7) {
                xp += 10;
                details.push(`📅 Alte Note überarbeitet (${Math.round(daysSinceCreation)} Tage alt): +10`);
            }

            return { total: xp, details, words, links: links.length, ownRatio };
        });
    }

    async getTotalCultivationXP() {
        const files = this.app.vault.getMarkdownFiles();
        let totalXP = 0;
        let cultivatedCount = 0;

        for (const file of files) {
            const cache = this.app.metadataCache.getFileCache(file);
            const cultivationXP = cache?.frontmatter?.cultivation_xp;
            if (cultivationXP && cultivationXP > 0) {
                totalXP += cultivationXP;
                cultivatedCount++;
            }
        }

        return { totalXP, cultivatedCount, totalNotes: files.length };
    }

    getCultivationLevel(xp) {
        if (xp < 100) return 1;
        if (xp < 300) return 2;
        if (xp < 700) return 3;
        if (xp < 1500) return 4;
        if (xp < 3000) return 5;
        if (xp < 6000) return 6;
        if (xp < 12000) return 7;
        if (xp < 25000) return 8;
        return 9;
    }

    getCultivationLevelName(level) {
        const names = [
            "",
            "凡人 Sterblicher",
            "入門 Eingeweihter",
            "築基 Fundament",
            "開光 Erleuchtung",
            "金丹 Goldener Kern",
            "元嬰 Geist-Embryo",
            "出竅 Seelen-Austritt",
            "分神 Geist-Teilung",
            "大乘 Große Vollendung"
        ];
        return names[level] || "Unknown";
    }

    getCultivationNextLevelXP(level) {
        const thresholds = [0, 100, 300, 700, 1500, 3000, 6000, 12000, 25000, Infinity];
        return thresholds[level + 1] || Infinity;
    }

    async cultivateCurrentNote() {
        const activeFile = this.app.workspace.getActiveFile();

        if (!activeFile) {
            new Notice(this.lang.cultivationNoNoteOpen);
            return;
        }

        // Calculate XP
        const xpResult = await this.calculateCultivationXP(activeFile);

        // Update Frontmatter
        await this.app.fileManager.processFrontMatter(activeFile, (fm) => {
            fm.cultivation_xp = xpResult.total;
            fm.cultivation_count = (fm.cultivation_count || 0) + 1;
            fm.last_cultivation = new Date().toISOString().split('T')[0];
        });

        // Get updated total
        const cultivationData = await this.getTotalCultivationXP();
        const level = this.getCultivationLevel(cultivationData.totalXP);
        const levelName = this.getCultivationLevelName(level);
        const nextLevelXP = this.getCultivationNextLevelXP(level);

        // Show Result Notice
        new Notice(`${this.lang.cultivationSuccess}
━━━━━━━━━━━━━━━━━━━━━━━━━━━
${this.lang.cultivationNote}: ${activeFile.basename}
${this.lang.cultivationEarned}: ${xpResult.total} XP

${this.lang.cultivationDetails}:
${xpResult.details.join('\n')}

${this.lang.cultivationTotalXP}: ${cultivationData.totalXP} / ${nextLevelXP}
${this.lang.cultivationLevel}: ${level} - ${levelName}
${this.lang.cultivationCultivatedNotes}: ${cultivationData.cultivatedCount} / ${cultivationData.totalNotes}
━━━━━━━━━━━━━━━━━━━━━━━━━━━`, 10000);

        // Refresh dashboard
        this.refresh();
    }

    // ═══════════════════════════════════════════════════════════
    // END CULTIVATION SYSTEM
    // ═══════════════════════════════════════════════════════════

    async renderHeader(container, stats) {
        const header = container.createDiv('goldweaver-header');

        const titleRow = header.createDiv('header-title-row');
        titleRow.createEl('h1', { text: `🏮 ${this.lang.shenLevel} ${stats.currentLevel} - ${stats.rankTitles[stats.currentLevel - 1]}` });

        const helpButton = titleRow.createEl('button', {
            text: this.lang.helpButton,
            cls: 'goldweaver-help-button'
        });

        helpButton.addEventListener('click', () => {
            new GoldweaverHelpModal(this.app, this.plugin, this.lang).open();
        });

        // Daily Quote
        const quote = await loadRandomQuote(this.plugin);
        if (quote) {
            const quoteContainer = header.createDiv('goldweaver-quote');

            if (quote.text) {
                quoteContainer.createEl('p', {
                    text: quote.text,
                    cls: 'quote-text'
                });
            }

            if (quote.translation) {
                quoteContainer.createEl('p', {
                    text: `"${quote.translation}"`,
                    cls: 'quote-translation'
                });
            }

            if (quote.source) {
                quoteContainer.createEl('p', {
                    text: `— ${quote.source}`,
                    cls: 'quote-source'
                });
            }
        }
    }

async renderCultivation(container) {
    const section = container.createDiv('goldweaver-cultivation-section');
    section.createEl('h2', { text: this.lang.cultivationTitle });

    // Get cultivation data
    const cultivationData = await this.getTotalCultivationXP();
    const level = this.getCultivationLevel(cultivationData.totalXP);
    const levelName = this.getCultivationLevelName(level);
    const nextLevelXP = this.getCultivationNextLevelXP(level);
    const progress = nextLevelXP !== Infinity
        ? (cultivationData.totalXP / nextLevelXP) * 100
        : 100;

    // Level Display
    const levelDiv = section.createDiv('cultivation-level-display');
    levelDiv.createEl('div', {
        text: `${this.lang.cultivationStage}: ${levelName} (${level})`,
        cls: 'cultivation-level-text'
    });

    const xpText = section.createEl('p');
    const xpSpan = xpText.createEl('strong');
    xpSpan.setText(`${cultivationData.totalXP}`);
    if (nextLevelXP !== Infinity) {
        xpText.appendText(` / ${nextLevelXP} XP`);
    } else {
        xpText.appendText(` ${this.lang.cultivationMaxReached}`);
    }

    // Progress Bar
    if (nextLevelXP !== Infinity) {
        const progressWidth = 20;
        const filledWidth = Math.round((progress / 100) * progressWidth);
        const progressBar = "█".repeat(filledWidth) + "░".repeat(progressWidth - filledWidth);
        section.createEl('p', {
            text: `[${progressBar}] ${Math.round(progress)}%`,
            cls: 'cultivation-progress'
        });
    }

    // Cultivate Button
    const buttonDiv = section.createDiv('cultivation-button-container');
    const cultivateBtn = buttonDiv.createEl('button', {
        text: this.lang.cultivationButton,
        cls: 'cultivation-button'
    });

    cultivateBtn.addEventListener('click', async () => {
        await this.cultivateCurrentNote();
    });

    // Statistics
    const statsDiv = section.createDiv('cultivation-stats');
    const percentage = cultivationData.totalNotes > 0
        ? ((cultivationData.cultivatedCount / cultivationData.totalNotes) * 100).toFixed(1)
        : 0;

    statsDiv.createEl('p', {
        text: `${this.lang.cultivationStatsLabel}: ${cultivationData.cultivatedCount} / ${cultivationData.totalNotes} (${percentage}%)`
    });
}

renderProgress(container, stats) {
    const section = container.createDiv('goldweaver-section');
    section.createEl('h2', { text: this.lang.progress });

    const progressWidth = 20;
    const filledWidth = Math.round((stats.nextLevelProgress / 100) * progressWidth);
    const progressBar = "█".repeat(filledWidth) + "░".repeat(progressWidth - filledWidth);

    const progressText = section.createEl('p');
    const pointsSpan = progressText.createEl('strong');
    pointsSpan.setText(stats.finalShenPoints.toString());
    progressText.appendText(` ${this.lang.shenPoints} | `);
    const percentSpan = progressText.createEl('strong');
    percentSpan.setText(Math.round(stats.nextLevelProgress).toString() + '%');
    progressText.appendText(` ${this.lang.toLevel} ${stats.currentLevel + 1}`);

    section.createEl('p').setText(`[${progressBar}]`);
}



// Neue Hilfsfunktion für fette Zellen
createBoldCell(text) {
    const strong = document.createElement('strong');
    strong.setText(text);
    return strong;
}

renderPoints(container, stats) {
    const section = container.createDiv('goldweaver-section');
    section.createEl('h2', { text: this.lang.pointsBreakdown });

    const table = section.createEl('table', 'goldweaver-table');
    const header = table.createEl('tr');
    header.createEl('th', { text: this.lang.component });
    header.createEl('th', { text: this.lang.value });
    header.createEl('th', { text: this.lang.points });
    header.createEl('th', { text: this.lang.total });

    this.addTableRow(table, [this.lang.notes, stats.totalNotes.toString(), `×${this.plugin.settings.notePoints} = ${Math.round(stats.totalNotes * this.plugin.settings.notePoints)}`, '']);
    this.addTableRow(table, [this.lang.links, stats.linkCount.toString(), `×${this.plugin.settings.linkPoints} = ${Math.round(stats.linkCount * this.plugin.settings.linkPoints)}`, '']);
    this.addTableRow(table, [this.lang.mocs, stats.mocs.toString(), `×${this.plugin.settings.mocPoints} = ${Math.round(stats.mocs * this.plugin.settings.mocPoints)}`, '']);
    this.addTableRow(table, [this.lang.syntheseMemos, stats.synthesen.toString(), `×${this.plugin.settings.synthesisPoints} = ${Math.round(stats.synthesen * this.plugin.settings.synthesisPoints)}`, '']);
    this.addTableRow(table, [this.lang.coverageBonus, `${Math.round(stats.coverageRatio)}%`, `×${this.plugin.settings.coverageMultiplier} = ${Math.round(stats.coverageRatio * this.plugin.settings.coverageMultiplier)}`, '']);

    this.addTableRow(table, [this.lang.basePoints, '', '', `**${stats.baseShenPoints}**`]);
    this.addTableRow(table, [this.lang.consistencyMultiplier, `${stats.consistency.multiplier.toFixed(2)}x`, `× ${stats.consistency.multiplier.toFixed(2)}`, `**${stats.finalShenPoints}**`]);
}

addTableRow(table, cells) {
    const row = table.createEl('tr');
    cells.forEach(cell => {
        const td = row.createEl('td');
        const cellString = String(cell);
        
        // Einfache Fett-Erkennung für **text**
        if (cellString.startsWith('**') && cellString.endsWith('**')) {
            const boldEl = td.createEl('strong');
            boldEl.setText(cellString.slice(2, -2));
        } else {
            td.setText(cellString);
        }
    });
}



    renderNetworkAnalysis(container, stats) {
        const section = container.createDiv('goldweaver-section');
        section.createEl('h2', { text: this.lang.networkAnalysis });

        const table = section.createEl('table', 'goldweaver-table');
        const header = table.createEl('tr');
        header.createEl('th', { text: this.lang.metric });
        header.createEl('th', { text: this.lang.value });
        header.createEl('th', { text: this.lang.quality });

        this.addTableRow(table, [this.lang.linkInstances, stats.totalLinkInstances, this.getQualityIndicator(stats.totalLinkInstances / Math.max(stats.totalNotes, 1), 3)]);
        this.addTableRow(table, [this.lang.uniqueLinks, stats.uniqueLinks, this.getQualityIndicator(stats.uniqueLinks / Math.max(stats.totalNotes, 1), 1.5)]);
        this.addTableRow(table, [this.lang.notesWithOutgoing, `${stats.notesWithOutgoingLinks} / ${stats.totalNotes}`, this.getQualityIndicator(stats.notesWithOutgoingLinks / Math.max(stats.totalNotes, 1), 0.8)]);
        this.addTableRow(table, [this.lang.notesWithIncoming, `${stats.notesWithIncomingLinks} / ${stats.totalNotes}`, this.getQualityIndicator(stats.coverageRatio / 100, 0.8)]);
        this.addTableRow(table, [this.lang.coverageRatio, `${Math.round(stats.coverageRatio)}%`, this.getQualityIndicator(stats.coverageRatio / 100, 0.9)]);
        this.addTableRow(table, [this.lang.orphanedNotes, stats.orphanedNotes, this.getQualityIndicator(1 - (stats.orphanedNotes / Math.max(stats.totalNotes, 1)), 0.7, true)]);

        if (stats.orphanedNotes > stats.totalNotes * 0.3) {
            const warning = section.createDiv('goldweaver-warning');
            warning.createEl('p', { text: `⚠️ ${stats.orphanedNotes} ${this.lang.orphanedWarning}` });
        }
    }

    getQualityIndicator(ratio, target, invert = false) {
        const value = invert ? 1 - ratio : ratio;
        if (value >= target) return this.lang.excellent;
        if (value >= target * 0.7) return this.lang.good;
        if (value >= target * 0.5) return this.lang.okay;
        return this.lang.needsImprovement;
    }

    renderConsistency(container, stats) {
        const section = container.createDiv('goldweaver-section');
        section.createEl('h2', { text: this.lang.consistencyAnalysis });

        const table = section.createEl('table', 'goldweaver-table');
        const header = table.createEl('tr');
        header.createEl('th', { text: this.lang.timeframe });
        header.createEl('th', { text: this.lang.activeDays });
        header.createEl('th', { text: this.lang.maximum });
        header.createEl('th', { text: this.lang.contribution });

        this.addTableRow(table, [this.lang.last30Days, stats.consistency.days30, 30, `${Math.round((stats.consistency.days30 / 30) * 100)}%`]);
        this.addTableRow(table, [this.lang.last90Days, stats.consistency.days90, 90, `${Math.round((stats.consistency.days90 / 90) * 100)}%`]);
        this.addTableRow(table, [this.lang.last365Days, stats.consistency.days365, 365, `${Math.round((stats.consistency.days365 / 365) * 100)}%`]);

        section.createEl('p', { text: this.lang.multiplierText.replace('{0}', stats.consistency.multiplier.toFixed(2)) });
    }

    renderEnergy(container, stats) {
        const section = container.createDiv('goldweaver-section');
        section.createEl('h2', { text: this.lang.energyBalance });

        const table = section.createEl('table', 'goldweaver-table');
        const header = table.createEl('tr');
        header.createEl('th', { text: this.lang.energyType });
        header.createEl('th', { text: this.lang.value });
        header.createEl('th', { text: this.lang.balance });

        const maxEnergy = Math.max(stats.energyBalance.konfuzianisch, stats.energyBalance.daoistisch, stats.energyBalance.buddhistisch) || 1;

        this.addTableRow(table, [this.lang.confucian, Math.round(stats.energyBalance.konfuzianisch), this.createEnergyBar(stats.energyBalance.konfuzianisch, maxEnergy)]);
        this.addTableRow(table, [this.lang.daoist, Math.round(stats.energyBalance.daoistisch), this.createEnergyBar(stats.energyBalance.daoistisch, maxEnergy)]);
        this.addTableRow(table, [this.lang.buddhist, Math.round(stats.energyBalance.buddhistisch), this.createEnergyBar(stats.energyBalance.buddhistisch, maxEnergy)]);
    }

    createEnergyBar(value, max) {
        const width = 12;
        const filled = Math.round((value / max) * width);
        return "█".repeat(filled) + "░".repeat(width - filled);
    }

    renderQuests(container, stats) {
        const section = container.createDiv('goldweaver-section');
        section.createEl('h2', { text: this.lang.yourQuests });

        const quests = this.generateQuests(stats.energyBalance, stats.mocs, stats.synthesen, stats.uniqueLinks, stats.totalNotes);
        quests.forEach(quest => {
            this.createQuestElement(section, quest);
        });
    }

    createQuestElement(container, questText) {
        const p = container.createEl('p');

        // Parse **bold** text
        const parts = questText.split(/(\*\*.*?\*\*)/g);

        parts.forEach(part => {
            if (part.startsWith('**') && part.endsWith('**')) {
                const strong = p.createEl('strong');
                strong.setText(part.slice(2, -2));
            } else if (part) {
                p.appendText(part);
            }
        });
    }

    generateQuests(energyBalance, mocs, synthesen, links, totalNotes) {
        const quests = [];

        const energies = [
            { name: "konfuzianisch", value: energyBalance.konfuzianisch, emoji: "🏛️" },
            { name: "daoistisch", value: energyBalance.daoistisch, emoji: "🌊" },
            { name: "buddhistisch", value: energyBalance.buddhistisch, emoji: "🧘" }
        ];

        energies.sort((a, b) => a.value - b.value);
        const weakestEnergy = energies[0];

        if (weakestEnergy.name === "konfuzianisch") {
            quests.push(`${weakestEnergy.emoji} **${this.lang.orderQuest}**: ${this.lang.createMocs}`);
            quests.push(`${weakestEnergy.emoji} **${this.lang.structureQuest}**: ${this.lang.organize3Notes}`);
        } else if (weakestEnergy.name === "daoistisch") {
            quests.push(`${weakestEnergy.emoji} **${this.lang.flowQuest}**: ${this.lang.create5Links}`);
            quests.push(`${weakestEnergy.emoji} **${this.lang.creativityQuest}**: ${this.lang.connect2Topics}`);
        } else {
            quests.push(`${weakestEnergy.emoji} **${this.lang.wisdomQuest}**: ${this.lang.writeSynthesis}`);
            quests.push(`${weakestEnergy.emoji} **${this.lang.reflectionQuest}**: ${this.lang.ask2Questions}`);
        }

        const mocTarget = Math.ceil(totalNotes * 0.03);
        if (mocs < mocTarget) {
            quests.push(`🏛️ **${this.lang.mocDevelopment}**: ${this.lang.reachMocs.replace('{0}', mocTarget).replace('{1}', mocs)}`);
        }

        if (synthesen < 1) {
            quests.push(`🧘 **${this.lang.wisdomBeginning}**: ${this.lang.firstSynthesis}`);
        }

        const linkTarget = Math.ceil(totalNotes * 1.5);
        if (links < linkTarget) {
            quests.push(`🌊 **${this.lang.networking}**: ${this.lang.reachLinks.replace('{0}', linkTarget).replace('{1}', links)}`);
        }

        quests.push(`🔸 **${this.lang.dailyPractice}**: ${this.lang.weaveThread}`);

        return quests;
    }

    renderLYTArchetypes(container, stats) {
        if (!this.plugin.settings.showLYTArchetypes) return;

        const section = container.createDiv('goldweaver-section');
        section.createEl('h2', { text: this.lang.lytArchetypesTitle });

        const lyt = stats.lytArchetypes;

        // Check if there's any data
        if (lyt.totalRated === 0) {
            section.createEl('p', { text: this.lang.lytNoData, cls: 'lyt-no-data' });
            return;
        }

        const table = section.createEl('table', 'goldweaver-table');
        const header = table.createEl('tr');
        header.createEl('th', { text: this.lang.lytArchetype });
        header.createEl('th', { text: this.lang.lytTotal });
        header.createEl('th', { text: this.lang.lytAverage });
        header.createEl('th', { text: this.lang.lytBalance });

        // Find max total for bar scaling
        const maxTotal = Math.max(
            lyt.innerGuide.total,
            lyt.synthesizer.total,
            lyt.producer.total,
            lyt.creative.total
        ) || 1;

        this.addLYTRow(table, this.lang.lytInnerGuide, lyt.innerGuide, maxTotal);
        this.addLYTRow(table, this.lang.lytSynthesizer, lyt.synthesizer, maxTotal);
        this.addLYTRow(table, this.lang.lytProducer, lyt.producer, maxTotal);
        this.addLYTRow(table, this.lang.lytCreative, lyt.creative, maxTotal);

        // Footer note
        const footerText = this.lang.lytBasedOn
            .replace('{0}', lyt.totalRated)
            .replace('{1}', stats.totalNotes);
        section.createEl('p', { text: `📊 ${footerText}`, cls: 'lyt-footer' });
    }

    addLYTRow(table, label, data, max) {
        const row = table.createEl('tr');
        row.createEl('td', { text: label });
        row.createEl('td', { text: data.total.toString() });

        const avgCell = row.createEl('td');
        if (data.totalCount > 0) {
            avgCell.setText(`(${data.average.toFixed(1)})`);
        } else {
            avgCell.setText('-');
        }

        const barCell = row.createEl('td');
        barCell.setText(this.createLYTBar(data.total, max));
    }

    createLYTBar(value, max) {
        const width = 12;
        const filled = Math.round((value / max) * width);
        return "█".repeat(filled) + "░".repeat(width - filled);
    }
}

class GoldweaverHelpModal extends Modal {
    constructor(app, plugin, lang) {
        super(app);
        this.plugin = plugin;
        this.lang = lang;
    }

    onOpen() {
        const { contentEl } = this;
        const lang = this.lang;

        contentEl.empty();
        contentEl.addClass('goldweaver-help-modal');

        // Title
        contentEl.createEl('h2', { text: lang.helpTitle });

        // Quote
        const quoteDiv = contentEl.createDiv('goldweaver-quote');
        quoteDiv.createEl('p', { text: lang.helpQuote, cls: 'chinese-quote' });
        quoteDiv.createEl('p', { text: lang.helpQuoteTranslation, cls: 'quote-translation' });
        quoteDiv.createEl('p', { text: lang.helpQuoteSource, cls: 'quote-source' });

        // Story
        contentEl.createEl('p', { text: lang.helpStory, cls: 'help-story' });

        // System Title
        contentEl.createEl('h3', { text: this.lang.helpSystemTitle });

        // Points
        contentEl.createEl('h4', { text: lang.helpPointsTitle });
        const pointsP = contentEl.createEl('p', { cls: 'help-section' });
        lang.helpPoints.split('\n').forEach(line => {
            pointsP.createEl('div', { text: line });
        });

        // Energies
        contentEl.createEl('h4', { text: lang.helpEnergiesTitle });
        const energiesP = contentEl.createEl('p', { cls: 'help-section' });
        lang.helpEnergies.split('\n').forEach(line => {
            energiesP.createEl('div', { text: line });
        });

        // Consistency
        contentEl.createEl('h4', { text: lang.helpConsistencyTitle });
        contentEl.createEl('p', { text: lang.helpConsistency, cls: 'help-section' });

        // LYT Archetypes
        contentEl.createEl('h4', { text: lang.helpLYTTitle });
        const lytP = contentEl.createEl('p', { cls: 'help-section' });
        lang.helpLYT.split('\n').forEach(line => {
            lytP.createEl('div', { text: line });
        });

        // Close button
        const buttonDiv = contentEl.createDiv('modal-button-container');
        const closeButton = buttonDiv.createEl('button', { text: lang.helpClose, cls: 'mod-cta' });
        closeButton.addEventListener('click', () => this.close());
    }

    onClose() {
        const { contentEl } = this;
        contentEl.empty();
    }
}

// Custom Folder Selector Component
class FolderSuggestComponent {
    constructor(containerEl, app, folders, onAdd, onRemove) {
        this.containerEl = containerEl;
        this.app = app;
        // Ensure folders is always an array
        this.folders = Array.isArray(folders) ? folders : [];
        this.onAdd = onAdd;
        this.onRemove = onRemove;

        try {
            this.render();
        } catch (error) {
            console.error('FolderSuggestComponent render error:', error);
            this.containerEl.createDiv().setText('Error loading folder selector');
        }
    }

    getAllFolders() {
        const folders = [];
        const files = this.app.vault.getAllLoadedFiles();

        files.forEach(file => {
            if (file.children) { // It's a folder
                folders.push(file.path);
            }
        });

        return folders.sort();
    }

    render() {
        this.containerEl.empty();

        // Create chips container
        const chipsContainer = this.containerEl.createDiv('goldweaver-folder-chips');

        this.folders.forEach((folder, index) => {
            const chip = chipsContainer.createDiv('goldweaver-folder-chip');
            chip.createSpan({ text: folder, cls: 'goldweaver-folder-chip-text' });

            const removeBtn = chip.createSpan({ text: '×', cls: 'goldweaver-folder-chip-remove' });
            removeBtn.addEventListener('click', () => {
                this.folders.splice(index, 1);
                this.onRemove(this.folders);
                this.render();
            });
        });

        // Create input with suggestions
        const inputContainer = this.containerEl.createDiv('goldweaver-folder-input-container');
        const input = inputContainer.createEl('input', {
            type: 'text',
            placeholder: 'Type to search folders...',
            cls: 'goldweaver-folder-input'
        });

        const suggestionsContainer = inputContainer.createDiv('goldweaver-folder-suggestions');
        suggestionsContainer.style.display = 'none';

        let currentSuggestions = [];

        input.addEventListener('input', () => {
            const query = input.value.toLowerCase();

            if (query.length === 0) {
                suggestionsContainer.style.display = 'none';
                return;
            }

            const allFolders = this.getAllFolders();
            currentSuggestions = allFolders.filter(folder =>
                folder.toLowerCase().includes(query) &&
                !this.folders.includes(folder)
            );

            if (currentSuggestions.length > 0) {
                suggestionsContainer.empty();
                suggestionsContainer.style.display = 'block';

                currentSuggestions.slice(0, 10).forEach(folder => {
                    const suggestion = suggestionsContainer.createDiv('goldweaver-folder-suggestion');
                    suggestion.setText(folder);

                    suggestion.addEventListener('click', () => {
                        this.addFolder(folder);
                        input.value = '';
                        suggestionsContainer.style.display = 'none';
                    });
                });
            } else {
                suggestionsContainer.style.display = 'none';
            }
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && currentSuggestions.length > 0) {
                e.preventDefault();
                this.addFolder(currentSuggestions[0]);
                input.value = '';
                suggestionsContainer.style.display = 'none';
            } else if (e.key === 'Escape') {
                suggestionsContainer.style.display = 'none';
            }
        });

        // Close suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!inputContainer.contains(e.target)) {
                suggestionsContainer.style.display = 'none';
            }
        });
    }

    addFolder(folder) {
        if (!this.folders.includes(folder)) {
            this.folders.push(folder);
            this.onAdd(this.folders);
            this.render();
        }
    }
}

class GoldweaverSettingTab extends PluginSettingTab {
    constructor(app, plugin) {
        super(app, plugin);
        this.plugin = plugin;
        this.lang = null;
    }

    async display() {
        const { containerEl } = this;

        // Load current locale
        this.lang = await loadLocale(this.plugin, this.plugin.settings.locale);

        containerEl.empty();
        containerEl.createEl('h2', { text: this.lang.settingsTitle });

        // === GENERAL SETTINGS ===
        new Setting(containerEl)
            .setName(this.lang.languageName)
            .setDesc(this.lang.languageDesc)
            .addDropdown(dropdown => {
                // Add all available locales
                Object.keys(AVAILABLE_LOCALES).forEach(localeId => {
                    dropdown.addOption(localeId, AVAILABLE_LOCALES[localeId]);
                });
                dropdown.setValue(this.plugin.settings.locale)
                    .onChange(async (value) => {
                        this.plugin.settings.locale = value;
                        await this.plugin.saveSettings();
                        this.plugin.refreshAllViews();
                        await this.display();
                    });
            });

        new Setting(containerEl)
            .setName(this.lang.autoRefreshName)
            .setDesc(this.lang.autoRefreshDesc)
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.autoRefresh)
                .onChange(async (value) => {
                    this.plugin.settings.autoRefresh = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName(this.lang.refreshIntervalName)
            .setDesc(this.lang.refreshIntervalDesc)
            .addText(text => text
                .setValue(this.plugin.settings.refreshInterval.toString())
                .onChange(async (value) => {
                    this.plugin.settings.refreshInterval = Number(value);
                    await this.plugin.saveSettings();
                }));

        // Excluded Folders with FolderSuggestComponent
        const excludedFoldersSetting = new Setting(containerEl)
            .setName(this.lang.excludedFoldersName)
            .setDesc(this.lang.excludedFoldersDesc);

        const excludedFoldersContainer = excludedFoldersSetting.controlEl.createDiv();
        new FolderSuggestComponent(
            excludedFoldersContainer,
            this.app,
            this.plugin.settings.excludedFolders,
            async (folders) => {
                this.plugin.settings.excludedFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            },
            async (folders) => {
                this.plugin.settings.excludedFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            }
        );

        new Setting(containerEl)
            .setName(this.lang.linkCountingName)
            .setDesc(this.lang.linkCountingDesc)
            .addDropdown(dropdown => dropdown
                .addOption('instances', this.lang.linkCountingInstances)
                .addOption('unique', this.lang.linkCountingUnique)
                .setValue(this.plugin.settings.linkCountingMethod)
                .onChange(async (value) => {
                    this.plugin.settings.linkCountingMethod = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName(this.lang.lytToggleName)
            .setDesc(this.lang.lytToggleDesc)
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.showLYTArchetypes)
                .onChange(async (value) => {
                    this.plugin.settings.showLYTArchetypes = value;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        // === LYT FOLDER ASSIGNMENTS SECTION ===
        containerEl.createEl('h3', { text: this.lang.lytFolderSection });

        // Inner Guide Folders
        const innerGuideSetting = new Setting(containerEl)
            .setName(this.lang.lytInnerGuideFoldersName)
            .setDesc(this.lang.lytInnerGuideFoldersDesc);

        const innerGuideContainer = innerGuideSetting.controlEl.createDiv();
        new FolderSuggestComponent(
            innerGuideContainer,
            this.app,
            this.plugin.settings.lytInnerGuideFolders,
            async (folders) => {
                this.plugin.settings.lytInnerGuideFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            },
            async (folders) => {
                this.plugin.settings.lytInnerGuideFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            }
        );

        // Synthesizer Folders
        const synthesizerSetting = new Setting(containerEl)
            .setName(this.lang.lytSynthesizerFoldersName)
            .setDesc(this.lang.lytSynthesizerFoldersDesc);

        const synthesizerContainer = synthesizerSetting.controlEl.createDiv();
        new FolderSuggestComponent(
            synthesizerContainer,
            this.app,
            this.plugin.settings.lytSynthesizerFolders,
            async (folders) => {
                this.plugin.settings.lytSynthesizerFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            },
            async (folders) => {
                this.plugin.settings.lytSynthesizerFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            }
        );

        // Producer Folders
        const producerSetting = new Setting(containerEl)
            .setName(this.lang.lytProducerFoldersName)
            .setDesc(this.lang.lytProducerFoldersDesc);

        const producerContainer = producerSetting.controlEl.createDiv();
        new FolderSuggestComponent(
            producerContainer,
            this.app,
            this.plugin.settings.lytProducerFolders,
            async (folders) => {
                this.plugin.settings.lytProducerFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            },
            async (folders) => {
                this.plugin.settings.lytProducerFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            }
        );

        // Creative Folders
        const creativeSetting = new Setting(containerEl)
            .setName(this.lang.lytCreativeFoldersName)
            .setDesc(this.lang.lytCreativeFoldersDesc);

        const creativeContainer = creativeSetting.controlEl.createDiv();
        new FolderSuggestComponent(
            creativeContainer,
            this.app,
            this.plugin.settings.lytCreativeFolders,
            async (folders) => {
                this.plugin.settings.lytCreativeFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            },
            async (folders) => {
                this.plugin.settings.lytCreativeFolders = folders;
                await this.plugin.saveSettings();
                this.plugin.refreshAllViews();
            }
        );

        // === POINT MULTIPLIERS SECTION ===
        containerEl.createEl('h3', { text: this.lang.pointMultipliersSection });

        new Setting(containerEl)
            .setName(this.lang.notePointsName)
            .setDesc(this.lang.notePointsDesc)
            .addText(text => text
                .setValue(this.plugin.settings.notePoints.toString())
                .onChange(async (value) => {
                    this.plugin.settings.notePoints = Number(value) || 1;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.linkPointsName)
            .setDesc(this.lang.linkPointsDesc)
            .addText(text => text
                .setValue(this.plugin.settings.linkPoints.toString())
                .onChange(async (value) => {
                    this.plugin.settings.linkPoints = Number(value) || 3;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.mocPointsName)
            .setDesc(this.lang.mocPointsDesc)
            .addText(text => text
                .setValue(this.plugin.settings.mocPoints.toString())
                .onChange(async (value) => {
                    this.plugin.settings.mocPoints = Number(value) || 10;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.synthesisPointsName)
            .setDesc(this.lang.synthesisPointsDesc)
            .addText(text => text
                .setValue(this.plugin.settings.synthesisPoints.toString())
                .onChange(async (value) => {
                    this.plugin.settings.synthesisPoints = Number(value) || 25;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.coverageMultiplierName)
            .setDesc(this.lang.coverageMultiplierDesc)
            .addText(text => text
                .setValue(this.plugin.settings.coverageMultiplier.toString())
                .onChange(async (value) => {
                    this.plugin.settings.coverageMultiplier = Number(value) || 2;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        // === CONSISTENCY SECTION ===
        containerEl.createEl('h3', { text: this.lang.consistencySection });

        new Setting(containerEl)
            .setName(this.lang.days30WeightName)
            .setDesc(this.lang.days30WeightDesc)
            .addText(text => text
                .setValue(this.plugin.settings.days30Weight.toString())
                .onChange(async (value) => {
                    this.plugin.settings.days30Weight = Number(value) || 3;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.days90WeightName)
            .setDesc(this.lang.days90WeightDesc)
            .addText(text => text
                .setValue(this.plugin.settings.days90Weight.toString())
                .onChange(async (value) => {
                    this.plugin.settings.days90Weight = Number(value) || 2;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.days365WeightName)
            .setDesc(this.lang.days365WeightDesc)
            .addText(text => text
                .setValue(this.plugin.settings.days365Weight.toString())
                .onChange(async (value) => {
                    this.plugin.settings.days365Weight = Number(value) || 1;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.consistencyMaxName)
            .setDesc(this.lang.consistencyMaxDesc)
            .addText(text => text
                .setValue(this.plugin.settings.consistencyMaxPossible.toString())
                .onChange(async (value) => {
                    this.plugin.settings.consistencyMaxPossible = Number(value) || 635;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.consistencyBonusName)
            .setDesc(this.lang.consistencyBonusDesc)
            .addText(text => text
                .setValue(this.plugin.settings.consistencyBonus.toString())
                .onChange(async (value) => {
                    this.plugin.settings.consistencyBonus = Number(value) || 0.5;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        // === ENERGY MULTIPLIERS SECTION ===
        containerEl.createEl('h3', { text: this.lang.energySection });

        new Setting(containerEl)
            .setName(this.lang.confucianMocName)
            .setDesc(this.lang.confucianMocDesc)
            .addText(text => text
                .setValue(this.plugin.settings.confucianMocMultiplier.toString())
                .onChange(async (value) => {
                    this.plugin.settings.confucianMocMultiplier = Number(value) || 25;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.confucianNoteMultName)
            .setDesc(this.lang.confucianNoteMultDesc)
            .addText(text => text
                .setValue(this.plugin.settings.confucianNoteMultiplier.toString())
                .onChange(async (value) => {
                    this.plugin.settings.confucianNoteMultiplier = Number(value) || 0.5;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.daoistLinkName)
            .setDesc(this.lang.daoistLinkDesc)
            .addText(text => text
                .setValue(this.plugin.settings.daoistLinkMultiplier.toString())
                .onChange(async (value) => {
                    this.plugin.settings.daoistLinkMultiplier = Number(value) || 2;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.daoistNoteMultName)
            .setDesc(this.lang.daoistNoteMultDesc)
            .addText(text => text
                .setValue(this.plugin.settings.daoistNoteMultiplier.toString())
                .onChange(async (value) => {
                    this.plugin.settings.daoistNoteMultiplier = Number(value) || 0.3;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.buddhistSynthesisName)
            .setDesc(this.lang.buddhistSynthesisDesc)
            .addText(text => text
                .setValue(this.plugin.settings.buddhistSynthesisMultiplier.toString())
                .onChange(async (value) => {
                    this.plugin.settings.buddhistSynthesisMultiplier = Number(value) || 30;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        new Setting(containerEl)
            .setName(this.lang.buddhistNoteMultName)
            .setDesc(this.lang.buddhistNoteMultDesc)
            .addText(text => text
                .setValue(this.plugin.settings.buddhistNoteMultiplier.toString())
                .onChange(async (value) => {
                    this.plugin.settings.buddhistNoteMultiplier = Number(value) || 0.2;
                    await this.plugin.saveSettings();
                    this.plugin.refreshAllViews();
                }));

        // === RESET BUTTON ===
        new Setting(containerEl)
            .setName(this.lang.resetToDefaults)
            .addButton(button => button
                .setButtonText(this.lang.resetToDefaults)
                .onClick(async () => {
                    if (confirm(this.lang.resetConfirm)) {
                        this.plugin.settings.notePoints = 1;
                        this.plugin.settings.linkPoints = 3;
                        this.plugin.settings.mocPoints = 10;
                        this.plugin.settings.synthesisPoints = 25;
                        this.plugin.settings.coverageMultiplier = 2;
                        this.plugin.settings.days30Weight = 3;
                        this.plugin.settings.days90Weight = 2;
                        this.plugin.settings.days365Weight = 1;
                        this.plugin.settings.consistencyMaxPossible = 635;
                        this.plugin.settings.consistencyBonus = 0.5;
                        this.plugin.settings.confucianMocMultiplier = 25;
                        this.plugin.settings.confucianNoteMultiplier = 0.5;
                        this.plugin.settings.daoistLinkMultiplier = 2;
                        this.plugin.settings.daoistNoteMultiplier = 0.3;
                        this.plugin.settings.buddhistSynthesisMultiplier = 30;
                        this.plugin.settings.buddhistNoteMultiplier = 0.2;
                        await this.plugin.saveSettings();
                        this.plugin.refreshAllViews();
                        this.display();
                    }
                }));
    }
}

module.exports = class GoldweaverPlugin extends Plugin {
    async onload() {
        console.log('Loading Goldweaver plugin...');
        await this.loadSettings();

        // Load locale
        this.lang = await loadLocale(this, this.settings.locale);

        this.registerView('goldweaver-view', (leaf) => new GoldweaverView(leaf, this));

        this.addRibbonIcon('star', this.lang.openGoldweaver, () => {
            this.activateView();
        });

        this.addCommand({
            id: 'open-goldweaver',
            name: this.lang.openDashboard,
            callback: () => {
                this.activateView();
            }
        });

        // Cultivation Command
        this.addCommand({
            id: 'cultivate-current-note',
            name: 'Kultiviere aktuelle Note',
            hotkeys: [{ modifiers: ["Mod", "Shift"], key: "k" }],
            callback: async () => {
                const view = this.app.workspace.getLeavesOfType('goldweaver-view')[0]?.view;
                if (view && view instanceof GoldweaverView) {
                    await view.cultivateCurrentNote();
                } else {
                    // If dashboard not open, show error
                    new Notice("❌ Bitte öffne erst das Goldweaver Dashboard!");
                }
            }
        });

        this.addSettingTab(new GoldweaverSettingTab(this.app, this));

        if (this.settings.autoRefresh) {
            this.startAutoRefresh();
        }

        console.log('Goldweaver plugin loaded successfully!');
    }

    async activateView() {
        const { workspace } = this.app;
        let leaf = workspace.getLeavesOfType('goldweaver-view')[0];
        
        if (!leaf) {
            leaf = workspace.getRightLeaf(false);
            await leaf.setViewState({ type: 'goldweaver-view', active: true });
        }
        
        workspace.revealLeaf(leaf);
    }

    startAutoRefresh() {
        this.refreshInterval = window.setInterval(() => {
            this.refreshAllViews();
        }, this.settings.refreshInterval * 60 * 1000);
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            window.clearInterval(this.refreshInterval);
        }
    }

    refreshAllViews() {
        this.app.workspace.getLeavesOfType('goldweaver-view').forEach(leaf => {
            if (leaf.view instanceof GoldweaverView) {
                leaf.view.refresh();
            }
        });
    }

    async loadSettings() {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());

        // Migrate old string-based excludedFolders to array
        if (typeof this.settings.excludedFolders === 'string') {
            this.settings.excludedFolders = this.settings.excludedFolders
                .split(',')
                .map(f => f.trim())
                .filter(f => f);
        }

        // Migrate old string-based folder settings to arrays
        if (typeof this.settings.lytInnerGuideFolders === 'string') {
            this.settings.lytInnerGuideFolders = this.settings.lytInnerGuideFolders
                .split(',')
                .map(f => f.trim())
                .filter(f => f);
        }
        if (typeof this.settings.lytSynthesizerFolders === 'string') {
            this.settings.lytSynthesizerFolders = this.settings.lytSynthesizerFolders
                .split(',')
                .map(f => f.trim())
                .filter(f => f);
        }
        if (typeof this.settings.lytProducerFolders === 'string') {
            this.settings.lytProducerFolders = this.settings.lytProducerFolders
                .split(',')
                .map(f => f.trim())
                .filter(f => f);
        }
        if (typeof this.settings.lytCreativeFolders === 'string') {
            this.settings.lytCreativeFolders = this.settings.lytCreativeFolders
                .split(',')
                .map(f => f.trim())
                .filter(f => f);
        }

        // Save migrated settings
        await this.saveSettings();
    }

    async saveSettings() {
        await this.saveData(this.settings);
        if (this.settings.autoRefresh) {
            this.stopAutoRefresh();
            this.startAutoRefresh();
        } else {
            this.stopAutoRefresh();
        }
    }

    onunload() {
        this.stopAutoRefresh();
        console.log('Goldweaver plugin unloaded');
    }
}