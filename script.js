document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // 1. Theme Switcher (Dark/Light Mode)
    // ==========================================
    // I added this to give the app a modern feel. 
    // We save the user's choice in localStorage so it remembers their preference.
    const themeToggle = document.getElementById('themeToggle');
    const htmlRoot = document.getElementById('htmlRoot');
    
    if (localStorage.getItem('theme') === 'dark') {
        htmlRoot.setAttribute('data-theme', 'dark');
        themeToggle.checked = true;
    }

    themeToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            htmlRoot.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
        } else {
            htmlRoot.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
        }
    });

    // ==========================================
    // 2. DOM Elements Mapping
    // ==========================================
    const textInput = document.getElementById('textInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const clearBtn = document.getElementById('clearBtn');
    const btnText = document.getElementById('btnText');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const resultsSection = document.getElementById('resultsSection');

    // Stats Elements
    const wordCountEl = document.getElementById('wordCount');
    const charCountEl = document.getElementById('charCount');
    const languageResultEl = document.getElementById('languageResult');
    
    // Results Elements
    const classificationResultEl = document.getElementById('classificationResult');
    const confidenceScoreEl = document.getElementById('confidenceScore');
    const complexityResultEl = document.getElementById('complexityResult');

    const sentimentIcon = document.getElementById('sentimentIcon');
    const sentimentText = document.getElementById('sentimentText');
    const wordFrequencyEl = document.getElementById('wordFrequency');
    const insightText = document.getElementById('insightText');

    // Progress Bars
    const scoreTechnicalEl = document.getElementById('scoreTechnical');
    const progressTechnicalEl = document.getElementById('progressTechnical');
    const scoreEducationalEl = document.getElementById('scoreEducational');
    const progressEducationalEl = document.getElementById('progressEducational');
    const scoreGeneralEl = document.getElementById('scoreGeneral');
    const progressGeneralEl = document.getElementById('progressGeneral');

    const historyListEl = document.getElementById('historyList');

    // ==========================================
    // 3. AI Dictionaries (Rule-Based Engine)
    // ==========================================
    // These are the keywords I use to classify the text and detect sentiment.
    const technicalKeywords = ['html', 'css', 'javascript', 'js', 'code', 'programming', 'software', 'developer', 'algorithm', 'function', 'database', 'api', 'tech', 'server', 'data', 'react', 'python', 'java', 'برمجة', 'كود', 'تطوير', 'خوارزمية', 'بيانات'];
    const educationalKeywords = ['learn', 'study', 'student', 'school', 'education', 'course', 'teacher', 'university', 'lesson', 'class', 'academy', 'read', 'book', 'تعلم', 'دراسة', 'مدرسة', 'طالب', 'جامعة', 'درس', 'تعليم'];
    
    const positiveKeywords = ['good', 'great', 'love', 'awesome', 'excellent', 'amazing', 'happy', 'positive', 'success', 'best', 'ممتاز', 'رائع', 'جيد', 'احب', 'نجاح', 'سعيد', 'مذهل', 'جميل'];
    const negativeKeywords = ['bad', 'hate', 'terrible', 'awful', 'worse', 'sad', 'negative', 'fail', 'worst', 'angry', 'سيء', 'اكره', 'فظيع', 'حزين', 'فشل', 'أسوأ', 'غاضب', 'ضعيف'];

    // Stop words to ignore when calculating word frequency (so we don't count "the" or "في" as top keywords)
    const stopWords = new Set(['the', 'is', 'at', 'which', 'on', 'and', 'a', 'to', 'in', 'of', 'it', 'that', 'for', 'with', 'as', 'this', 'was', 'but', 'by', 'are', 'not', 'from', 'or', 'have', 'an', 'they', 'you', 'all', 'we', 'can', 'في', 'من', 'على', 'إلى', 'لا', 'أن', 'عن', 'ما', 'هذا', 'كان', 'التي', 'الذي', 'هل', 'هو', 'مع', 'كل', 'وقد']);

    // Regex to detect language characters
    const arabicRegex = /[\u0600-\u06FF]/g;
    const englishRegex = /[a-zA-Z]/g;

    // ==========================================
    // 4. Initialize History
    // ==========================================
    let analysisHistory = JSON.parse(localStorage.getItem('aiTextHistory')) || [];
    renderHistory(); // Load previous sessions when page opens

    // ==========================================
    // 5. Main Analyze Logic
    // ==========================================
    analyzeBtn.addEventListener('click', () => {
        const text = textInput.value.trim();
        if (text === '') return;

        // Show a loading spinner to simulate AI processing time
        btnText.textContent = 'Processing...';
        loadingSpinner.classList.remove('hidden');
        analyzeBtn.disabled = true;

        // setTimeout used here just to give a cool "processing" effect
        setTimeout(() => {
            processText(text);
            
            // Reset button state
            btnText.textContent = 'Analyze Text';
            loadingSpinner.classList.add('hidden');
            analyzeBtn.disabled = false;
            
            // Show results with a CSS animation
            resultsSection.classList.remove('hidden');
            resultsSection.classList.remove('results-animate');
            void resultsSection.offsetWidth; // This forces the browser to restart the animation
            resultsSection.classList.add('results-animate');
        }, 800);
    });

    function processText(text) {
        const lowerText = text.toLowerCase();

        // --- A. Basic Text Stats ---
        // Using \p{L} in regex to match any letter (including Arabic) instead of just \w
        const wordsArr = lowerText.match(/\b\p{L}+\b/gu) || []; 
        const wordCount = wordsArr.length;
        const charCount = text.length;
        const sentences = text.split(/[.!?\n]+/).filter(s => s.trim().length > 0);
        const sentenceCount = sentences.length || (wordCount > 0 ? 1 : 0);

        // Animate numbers counting up
        animateValue(wordCountEl, parseInt(wordCountEl.textContent) || 0, wordCount, 800);
        animateValue(charCountEl, parseInt(charCountEl.textContent) || 0, charCount, 800);

        // --- B. Language Detection ---
        // I calculate how many Arabic vs English letters are in the text
        const arCount = (text.match(arabicRegex) || []).length;
        const enCount = (text.match(englishRegex) || []).length;
        
        let language = 'Unknown';
        if (arCount > 10 && enCount > 10) language = 'Mixed (AR & EN)';
        else if (arCount > enCount) language = 'Arabic';
        else if (enCount > 0) language = 'English';
        
        languageResultEl.textContent = language;

        // --- C. Complexity Detection ---
        let complexity = 'Simple';
        let compColor = '#10b981', compBg = '#d1fae5';
        
        if (wordCount > 100 || sentenceCount > 10) { 
            complexity = 'Complex'; compColor = '#ef4444'; compBg = '#fee2e2'; 
        } else if (wordCount > 30 || sentenceCount > 3) { 
            complexity = 'Medium'; compColor = '#f59e0b'; compBg = '#fef3c7'; 
        }
        
        complexityResultEl.textContent = complexity;
        complexityResultEl.style.color = compColor;
        // Fix for dark mode background
        complexityResultEl.style.backgroundColor = htmlRoot.getAttribute('data-theme') === 'dark' ? 'rgba(255,255,255,0.05)' : compBg;

        // --- D. Word Frequency (Smart Analysis) ---
        const wordCounts = {};
        wordsArr.forEach(w => {
            // Only count words longer than 2 letters that aren't in our stopWords list
            if (!stopWords.has(w) && w.length > 2) {
                wordCounts[w] = (wordCounts[w] || 0) + 1;
            }
        });
        
        // Sort words by count and grab the top 4
        const sortedFreq = Object.entries(wordCounts).sort((a,b) => b[1] - a[1]).slice(0, 4);
        wordFrequencyEl.innerHTML = '';
        
        if (sortedFreq.length === 0) {
            wordFrequencyEl.innerHTML = '<span class="text-muted" style="font-size:0.9rem">No keywords found</span>';
        } else {
            // Create UI tags for the top words
            sortedFreq.forEach(([word, count]) => {
                const tag = document.createElement('div');
                tag.className = 'tag';
                tag.innerHTML = `${word} <span class="tag-count">${count}</span>`;
                wordFrequencyEl.appendChild(tag);
            });
        }

        // --- E. Sentiment Analysis ---
        let posCount = 0, negCount = 0;
        // Check for positive keywords
        positiveKeywords.forEach(kw => { posCount += (lowerText.match(new RegExp(`\\b${kw}\\b`, 'gu')) || []).length; });
        // Check for negative keywords
        negativeKeywords.forEach(kw => { negCount += (lowerText.match(new RegExp(`\\b${kw}\\b`, 'gu')) || []).length; });
        
        let sentiment = 'Neutral', sentIcon = '<i class="fas fa-meh"></i>', sentClass = 'neutral-badge';
        if (posCount > negCount) { sentiment = 'Positive'; sentIcon = '<i class="fas fa-smile"></i>'; sentClass = 'positive-badge'; }
        else if (negCount > posCount) { sentiment = 'Negative'; sentIcon = '<i class="fas fa-frown"></i>'; sentClass = 'negative-badge'; }
        
        sentimentIcon.innerHTML = sentIcon;
        sentimentText.textContent = sentiment;
        sentimentText.className = `badge ${sentClass}`;

        // --- F. Main Classification & AI Confidence ---
        let techCount = 0, eduCount = 0;
        technicalKeywords.forEach(kw => { techCount += (lowerText.match(new RegExp(`\\b${kw}\\b`, 'gu')) || []).length; });
        educationalKeywords.forEach(kw => { eduCount += (lowerText.match(new RegExp(`\\b${kw}\\b`, 'gu')) || []).length; });

        const totalKeywords = techCount + eduCount;
        let techPercent = 0, eduPercent = 0, genPercent = 100;
        let confidence = 85;

        if (totalKeywords > 0) {
            // I use 92 here to always leave a small margin (8%) for "General" text elements
            techPercent = Math.round((techCount / totalKeywords) * 92);
            eduPercent = Math.round((eduCount / totalKeywords) * 92);
            genPercent = 100 - (techPercent + eduPercent);
            
            // Confidence increases if there's a clear dominant category
            const maxPercent = Math.max(techPercent, eduPercent, genPercent);
            confidence = Math.min(99, maxPercent + (totalKeywords * 2));
        }

        // Update Progress Bars smoothly
        setTimeout(() => {
            scoreTechnicalEl.textContent = `${techPercent}%`; progressTechnicalEl.style.width = `${techPercent}%`;
            scoreEducationalEl.textContent = `${eduPercent}%`; progressEducationalEl.style.width = `${eduPercent}%`;
            scoreGeneralEl.textContent = `${genPercent}%`; progressGeneralEl.style.width = `${genPercent}%`;
        }, 100);

        // Decide final classification based on the highest percentage
        let classification = 'General Text';
        let classColor = '#b45309', classBg = '#fef3c7';
        if (techPercent > eduPercent && techPercent >= 30) { 
            classification = 'Technical Text'; classColor = '#1d4ed8'; classBg = '#dbeafe'; 
        } else if (eduPercent > techPercent && eduPercent >= 30) { 
            classification = 'Educational Text'; classColor = '#047857'; classBg = '#d1fae5'; 
        }
        
        classificationResultEl.textContent = classification;
        // Adjust colors for dark mode visibility
        classificationResultEl.style.color = htmlRoot.getAttribute('data-theme') === 'dark' ? '#fbbf24' : classColor;
        if(classification === 'Technical Text') classificationResultEl.style.color = htmlRoot.getAttribute('data-theme') === 'dark' ? '#60a5fa' : classColor;
        if(classification === 'Educational Text') classificationResultEl.style.color = htmlRoot.getAttribute('data-theme') === 'dark' ? '#34d399' : classColor;
        classificationResultEl.style.backgroundColor = htmlRoot.getAttribute('data-theme') === 'dark' ? 'rgba(255,255,255,0.05)' : classBg;
        
        animateValue(confidenceScoreEl, 0, confidence, 1000, '%');

        // --- G. Smart Insights Generation ---
        // Dynamically writing a conclusion sentence based on the data we collected
        let insightMsg = `The text is analyzed as <strong>${classification}</strong> with a <strong>${sentiment.toLowerCase()}</strong> tone. `;
        if (language !== 'Unknown') insightMsg += `It is written primarily in <strong>${language}</strong>. `;
        if (sortedFreq.length > 0) {
            insightMsg += `The frequent use of words like "<strong>${sortedFreq[0][0]}</strong>" highly influences this classification. `;
        }
        
        insightText.innerHTML = insightMsg;

        // Save this run to history
        saveToHistory(text, classification, sentiment);
    }

    // ==========================================
    // 6. Save & Render History
    // ==========================================
    function saveToHistory(text, classification, sentiment) {
        // Only save the first 40 characters so it fits nicely in the UI
        const shortText = text.length > 40 ? text.substring(0, 40) + '...' : text;
        const newRecord = {
            id: Date.now(),
            text: shortText,
            classification: classification,
            sentiment: sentiment,
            date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        
        analysisHistory.unshift(newRecord); // Add to beginning of array
        if (analysisHistory.length > 5) analysisHistory.pop(); // Only keep the last 5 records
        
        localStorage.setItem('aiTextHistory', JSON.stringify(analysisHistory));
        renderHistory();
    }

    function renderHistory() {
        historyListEl.innerHTML = '';
        if (analysisHistory.length === 0) {
            historyListEl.innerHTML = '<p class="empty-history">No history yet. Start analyzing text to see it here.</p>';
            return;
        }

        // Loop through saved history and create UI elements
        analysisHistory.forEach(item => {
            const div = document.createElement('div');
            div.className = 'history-item';
            
            let badgeBg = '#f1f5f9', badgeColor = '#475569';
            if(item.classification.includes('Tech')) { badgeBg = '#dbeafe'; badgeColor = '#1d4ed8'; }
            if(item.classification.includes('Edu')) { badgeBg = '#d1fae5'; badgeColor = '#047857'; }

            const sentEmoji = item.sentiment === 'Positive' ? '<i class="fas fa-smile"></i>' : item.sentiment === 'Negative' ? '<i class="fas fa-frown"></i>' : '<i class="fas fa-meh"></i>';

            div.innerHTML = `
                <div class="history-text" title="${item.text}">"${item.text}"</div>
                <div class="history-meta">
                    <span class="history-badge" style="background:${badgeBg}; color:${badgeColor};">${item.classification}</span>
                    <span title="${item.sentiment}" class="history-sentiment-icon">${sentEmoji}</span>
                    <span class="history-date"><i class="far fa-clock"></i> ${item.date}</span>
                </div>
            `;
            historyListEl.appendChild(div);
        });
    }

    // ==========================================
    // 7. Helper Functions
    // ==========================================
    // Clear the form
    clearBtn.addEventListener('click', () => {
        textInput.value = '';
        resultsSection.classList.add('hidden');
        progressTechnicalEl.style.width = '0%';
        progressEducationalEl.style.width = '0%';
        progressGeneralEl.style.width = '0%';
    });

    // A cool function I found/wrote to animate numbers counting up from 0
    function animateValue(obj, start, end, duration, suffix = '') {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start) + suffix;
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }
});
