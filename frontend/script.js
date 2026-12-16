/* =========================================================
   COGNIFY - FRONTEND JAVASCRIPT
========================================================= */


/* =========================================================
   GENERATE STUDY MATERIAL
========================================================= */

async function generateStudy() {

    const studentClass =
        document.getElementById("studentClass").value;

    const subject =
        document.getElementById("subject").value;

    const chapter =
        document.getElementById("chapter").value;

    const difficulty =
        document.getElementById("difficulty").value;

    const pdfFile =
        document.getElementById("pdfFile").files[0];

    const resultBox =
        document.getElementById("result");

    const testArea =
        document.getElementById("testArea");


    /* Basic validation */

    if (!subject.trim() && !chapter.trim() && !pdfFile) {

        resultBox.innerText =
            "Please enter a subject/topic or upload a PDF.";

        return;
    }


    /* Clear previous test */

    testArea.innerHTML = "";


    /* Loading message */

    resultBox.innerHTML = `
        <div class="empty-result">
            <div class="empty-icon">⏳</div>

            <h3>Generating study material...</h3>

            <p>
                Cognify is preparing your learning content.
            </p>
        </div>
    `;


    try {

        const formData = new FormData();

        formData.append(
            "student_class",
            studentClass
        );

        formData.append(
            "subject",
            subject
        );

        formData.append(
            "chapter",
            chapter
        );

        formData.append(
            "difficulty",
            difficulty
        );


        if (pdfFile) {

            formData.append(
                "pdf",
                pdfFile
            );
        }


        const response = await fetch(
            "http://127.0.0.1:8000/generate-study",
            {
                method: "POST",
                body: formData
            }
        );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail ||
                "Something went wrong"
            );
        }


        /* Display formatted study material */

        resultBox.innerHTML =
            formatCognifyrial(data.result);


    } catch (error) {

        resultBox.innerHTML = `
            <div class="empty-result">

                <div class="empty-icon">⚠️</div>

                <h3>Unable to generate content</h3>

                <p>
                    ${error.message}
                </p>

            </div>
        `;

        console.error(error);
    }
}


/* =========================================================
   FORMAT STUDY MATERIAL
========================================================= */

function formatCognifyrial(text) {

    let html = text;


    /* Escape HTML */

    html = html
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");


    /* Bold text */

    html = html.replace(
        /\*\*(.*?)\*\*/g,
        "<strong>$1</strong>"
    );


    /* Main headings */

    html = html.replace(
        /^###\s*(\d+)\.\s*(?:\d+\s+)?(.*?)$/gm,
        '<h3 class="study-heading">$1. $2</h3>'
    );


    /* Secondary headings */

    html = html.replace(
        /^##\s*(.*?)$/gm,
        '<h2 class="study-heading-main">$1</h2>'
    );


    /* Horizontal lines */

    html = html.replace(
        /^---$/gm,
        '<div class="study-divider"></div>'
    );


    /* Numbered items */

    html = html.replace(
        /^\d+\.\s+(.*?)$/gm,
        '<div class="study-list-item">$1</div>'
    );


    /* Bullet items */

    html = html.replace(
        /^[-*]\s+(.*?)$/gm,
        '<div class="study-bullet">• $1</div>'
    );


    /* Line breaks */

    html = html.replace(
        /\n{2,}/g,
        "<br>"
    );

    html = html.replace(
        /\n/g,
        "<br>"
    );


    return html;
}


/* =========================================================
   GENERATE TEST
========================================================= */

async function generateTest() {

    const studentClass =
        document.getElementById("studentClass").value;

    const subject =
        document.getElementById("subject").value;

    const chapter =
        document.getElementById("chapter").value;

    const difficulty =
        document.getElementById("difficulty").value;

    const pdfFile =
        document.getElementById("pdfFile").files[0];

    const resultBox =
        document.getElementById("result");

    const testArea =
        document.getElementById("testArea");


    /* Basic validation */

    if (!subject.trim() && !chapter.trim() && !pdfFile) {

        resultBox.innerText =
            "Please enter a subject/topic or upload a PDF.";

        return;
    }


    /* Clear old content */

    resultBox.innerHTML = "";

    testArea.innerHTML = `
        <div class="result-box">
            <div class="empty-result">

                <div class="empty-icon">⏳</div>

                <h3>Creating your test...</h3>

                <p>
                    Cognify is preparing 20 questions.
                </p>

            </div>
        </div>
    `;


    try {

        const formData = new FormData();

        formData.append(
            "student_class",
            studentClass
        );

        formData.append(
            "subject",
            subject
        );

        formData.append(
            "chapter",
            chapter
        );

        formData.append(
            "difficulty",
            difficulty
        );


        if (pdfFile) {

            formData.append(
                "pdf",
                pdfFile
            );
        }


        const response = await fetch(
            "http://127.0.0.1:8000/generate-test",
            {
                method: "POST",
                body: formData
            }
        );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail ||
                "Could not generate test"
            );
        }


        const questions =
            data.questions;


        if (!questions ||
            questions.length === 0) {

            throw new Error(
                "No questions were generated."
            );
        }


        /* Clear loading */

        testArea.innerHTML = "";


        /* =========================================
           TEST HEADER
        ========================================= */

        const testHeader =
            document.createElement("div");

        testHeader.className =
            "test-header";


        testHeader.innerHTML = `

            <div>

                <h2>Assessment Test</h2>

                <p>
                    ${subject || "Study Assessment"}
                    ${chapter ? " • " + chapter : ""}
                </p>

            </div>

            <div class="test-badge">
                ${questions.length} Questions
            </div>

        `;


        testArea.appendChild(
            testHeader
        );


        /* =========================================
           QUESTIONS
        ========================================= */

        questions.forEach(
            (question, index) => {

                const questionBox =
                    document.createElement("div");


                questionBox.className =
                    "question-box";


                questionBox.innerHTML = `

                    <div class="question-number">
                        Question ${index + 1}
                        of ${questions.length}
                    </div>


                    <h3>
                        ${question.question}
                    </h3>


                    <div class="options">

                        <label>

                            <input
                                type="radio"
                                name="q${index}"
                                value="A"
                            >

                            <span class="option-letter">
                                A
                            </span>

                            <span>
                                ${question.options.A}
                            </span>

                        </label>


                        <label>

                            <input
                                type="radio"
                                name="q${index}"
                                value="B"
                            >

                            <span class="option-letter">
                                B
                            </span>

                            <span>
                                ${question.options.B}
                            </span>

                        </label>


                        <label>

                            <input
                                type="radio"
                                name="q${index}"
                                value="C"
                            >

                            <span class="option-letter">
                                C
                            </span>

                            <span>
                                ${question.options.C}
                            </span>

                        </label>


                        <label>

                            <input
                                type="radio"
                                name="q${index}"
                                value="D"
                            >

                            <span class="option-letter">
                                D
                            </span>

                            <span>
                                ${question.options.D}
                            </span>

                        </label>

                    </div>

                `;


                testArea.appendChild(
                    questionBox
                );
            }
        );


        /* =========================================
           SUBMIT BUTTON
        ========================================= */

        const submitButton =
            document.createElement("button");


        submitButton.className =
            "submit-test-button";


        submitButton.innerText =
            "Submit Test";


        submitButton.onclick =
            () => submitTest(questions);


        testArea.appendChild(
            submitButton
        );


        /* Scroll to test */

        testArea.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });


    } catch (error) {

        testArea.innerHTML = `
            <div class="result-box">

                <div class="empty-result">

                    <div class="empty-icon">
                        ⚠️
                    </div>

                    <h3>
                        Unable to create test
                    </h3>

                    <p>
                        ${error.message}
                    </p>

                </div>

            </div>
        `;

        console.error(error);
    }
}


/* =========================================================
   SUBMIT TEST
========================================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}

function submitTest(questions) {
    let score = 0, answered = 0;
    const review = [];
    questions.forEach((question, index) => {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        const chosen = selected ? selected.value : "";
        const correct = String(question.answer || "").trim().toUpperCase();
        if (chosen) answered++;
        const isCorrect = chosen === correct;
        if (isCorrect) score++;
        review.push({ question, chosen, correct, isCorrect, index });
    });
    const total = questions.length, wrong = answered - score;
    const percentage = Math.round((score / total) * 100), xp = score * 10;
    const performanceMessage = percentage >= 80 ? "Excellent work! You are building strong learning momentum." : percentage >= 60 ? "Good progress! Review a few answers and keep going." : percentage >= 40 ? "You are getting there. Use the answer review to strengthen your basics." : "Every attempt is progress. Review the answers and give it another try.";
    const reviewHTML = review.map(item => {
        const options = item.question.options || {};
        const chosenText = item.chosen ? options[item.chosen] : "Not answered";
        const correctText = options[item.correct] || item.correct;
        const status = item.isCorrect ? "CORRECT" : (item.chosen ? "NEEDS REVIEW" : "NOT ANSWERED");
        return `<article class="review-item ${item.isCorrect ? "correct" : "incorrect"}"><div class="review-status">${status} · QUESTION ${item.index + 1}</div><h4>${escapeHTML(item.question.question)}</h4><p class="${item.isCorrect ? "right-answer" : "wrong-answer"}">Your answer: ${escapeHTML(item.chosen ? item.chosen + ". " + chosenText : chosenText)}</p><p class="right-answer">Correct answer: ${escapeHTML(item.correct + ". " + correctText)}</p></article>`;
    }).join("");
    const resultBox = document.getElementById("result");
    resultBox.innerHTML = `<div class="test-result"><div class="eyebrow">SESSION COMPLETE · YOUR RESULTS</div><h2>Look at you go.</h2><div class="score-number">${score}<span style="font-size:22px;color:#91aa99"> / ${total}</span></div><div class="score-percentage">${percentage}% accuracy</div><div class="score-stats"><div class="score-card"><strong>${score}</strong><span>Correct</span></div><div class="score-card"><strong>${wrong}</strong><span>Incorrect</span></div><div class="score-card"><strong>${answered}</strong><span>Attempted</span></div><div class="score-card"><strong>+${xp}</strong><span>XP earned</span></div></div><div class="performance-message">${performanceMessage}</div><button class="review-toggle" id="reviewToggle" type="button">Show answer review ↓</button><div class="review-list" id="reviewList" hidden>${reviewHTML}</div></div>`;
    const toggle = document.getElementById("reviewToggle"), list = document.getElementById("reviewList");
    toggle.addEventListener("click", () => { list.hidden = !list.hidden; toggle.textContent = list.hidden ? "Show answer review ↓" : "Hide answer review ↑"; });
    resultBox.scrollIntoView({ behavior: "smooth", block: "start" });
}

const pdfInput =
    document.getElementById("pdfFile");


if (pdfInput) {

    pdfInput.addEventListener(
        "change",
        function () {

            const label =
                document.getElementById("pdfLabel");

            const box =
                this.closest(".upload-box");


            if (this.files[0]) {

                label.textContent =
                    this.files[0].name;

                box.classList.add(
                    "has-file"
                );

            } else {

                label.textContent =
                    "Upload PDF";

                box.classList.remove(
                    "has-file"
                );
            }

        }
    );
}

/* =========================================================
   AI VIVA PRACTICE
========================================================= */

let activeVivaSessionId = null;
let vivaSubmitting = false;

async function startViva() {
    const studentClass = document.getElementById("studentClass").value;
    const subject = document.getElementById("subject").value.trim();
    const topic = document.getElementById("chapter").value.trim();
    const difficulty = document.getElementById("difficulty").value;
    const questionCount = Number(document.getElementById("vivaQuestionCount").value);
    const workspace = document.getElementById("vivaWorkspace");
    const startButton = document.getElementById("startVivaButton");

    if (!subject || !topic) {
        workspace.hidden = false;
        workspace.innerHTML = '<p class="viva-error">Please enter both a subject and a topic in the form above.</p>';
        workspace.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
    }

    startButton.disabled = true;
    startButton.textContent = "Starting viva...";
    workspace.hidden = false;
    workspace.innerHTML = '<div class="viva-loading">✦ Generating your first viva question...</div>';

    try {
        const response = await fetch("http://127.0.0.1:8000/start-viva", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                student_class: studentClass,
                subject,
                topic,
                difficulty,
                question_count: questionCount
            })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "Unable to start viva.");

        activeVivaSessionId = data.session_id;
        renderVivaQuestion(data.question, data.question_number, data.total_questions);
    } catch (error) {
        workspace.innerHTML = `<p class="viva-error">${escapeHTML(error.message)}</p>`;
    } finally {
        startButton.disabled = false;
        startButton.innerHTML = 'Start AI Viva <span>↗</span>';
    }
}

function renderVivaQuestion(question, questionNumber, totalQuestions, previousEvaluation = null) {
    const workspace = document.getElementById("vivaWorkspace");
    const feedbackHTML = previousEvaluation ? `
        <div class="viva-feedback">
          <div class="viva-score">${escapeHTML(previousEvaluation.score)}/10 <span>Answer score</span></div>
          <h4>Examiner feedback</h4><p>${escapeHTML(previousEvaluation.feedback || "")}</p>
          ${Array.isArray(previousEvaluation.strengths) && previousEvaluation.strengths.length ? `<h4>What you did well</h4><ul>${previousEvaluation.strengths.map(x => `<li>${escapeHTML(x)}</li>`).join("")}</ul>` : ""}
          ${Array.isArray(previousEvaluation.improvements) && previousEvaluation.improvements.length ? `<h4>Areas to improve</h4><ul>${previousEvaluation.improvements.map(x => `<li>${escapeHTML(x)}</li>`).join("")}</ul>` : ""}
        </div>` : "";

    workspace.innerHTML = `
      ${feedbackHTML}
      <div class="viva-progress-row"><span>QUESTION ${questionNumber} OF ${totalQuestions}</span><span>${Math.round((questionNumber / totalQuestions) * 100)}%</span></div>
      <div class="viva-progress"><span style="width:${(questionNumber / totalQuestions) * 100}%"></span></div>
      <article class="viva-question-card">
        <span class="section-kicker">YOUR AI EXAMINER ASKS</span>
        <h3>${escapeHTML(question)}</h3>
        <label for="vivaAnswer">YOUR ANSWER</label>
        <textarea id="vivaAnswer" rows="5" placeholder="Type your answer here..."></textarea>
        <div class="viva-actions"><span class="privacy-note">Be clear and explain in your own words.</span><button class="primary-button" id="submitVivaButton" type="button" onclick="submitVivaAnswer()">Submit answer ↗</button></div>
      </article>`;
    workspace.hidden = false;
    workspace.scrollIntoView({ behavior: "smooth", block: "center" });
    const answerBox = document.getElementById("vivaAnswer");
    if (answerBox) answerBox.focus();
}

async function submitVivaAnswer() {
    if (vivaSubmitting || !activeVivaSessionId) return;
    const answerBox = document.getElementById("vivaAnswer");
    const answer = answerBox ? answerBox.value.trim() : "";
    if (!answer) {
        answerBox.focus();
        answerBox.setCustomValidity("Please enter your answer.");
        answerBox.reportValidity();
        answerBox.setCustomValidity("");
        return;
    }

    vivaSubmitting = true;
    const button = document.getElementById("submitVivaButton");
    button.disabled = true;
    button.textContent = "Evaluating...";
    try {
        const response = await fetch("http://127.0.0.1:8000/submit-viva-answer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session_id: activeVivaSessionId, answer })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "Unable to evaluate answer.");

        if (data.completed) {
            await finishViva(data.evaluation);
        } else {
            renderVivaQuestion(data.next_question, data.question_number, data.total_questions, data.evaluation);
        }
    } catch (error) {
        const workspace = document.getElementById("vivaWorkspace");
        const old = workspace.querySelector(".viva-error");
        if (old) old.remove();
        const message = document.createElement("p");
        message.className = "viva-error";
        message.textContent = error.message;
        workspace.prepend(message);
        button.disabled = false;
        button.textContent = "Try submitting again";
    } finally {
        vivaSubmitting = false;
    }
}

async function finishViva(lastEvaluation) {
    const workspace = document.getElementById("vivaWorkspace");
    workspace.innerHTML = '<div class="viva-loading">✦ Preparing your final performance report...</div>';
    try {
        const response = await fetch("http://127.0.0.1:8000/end-viva", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session_id: activeVivaSessionId })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "Unable to generate final report.");

        const report = data.report || {};
        workspace.innerHTML = `
          <div class="viva-report">
            <span class="section-kicker">VIVA SESSION COMPLETE</span>
            <h2>Your performance report</h2>
            <div class="viva-report-score">${escapeHTML(data.average_score)}<span>/10</span></div>
            <p class="viva-performance">${escapeHTML(report.performance || "Completed")}</p>
            <p>${escapeHTML(report.summary || "")}</p>
            <div class="viva-report-stats">
              <div><strong>${escapeHTML(data.total_score)}</strong><span>Total marks</span></div>
              <div><strong>${escapeHTML(data.maximum_score)}</strong><span>Maximum marks</span></div>
              <div><strong>${escapeHTML(data.answered_questions)}</strong><span>Answered</span></div>
            </div>
            ${renderVivaList("Strengths", report.strengths)}
            ${renderVivaList("Areas to improve", report.weaknesses)}
            ${renderVivaList("Suggestions", report.suggestions)}
            <button class="primary-button" type="button" onclick="resetViva()">Practise another viva ↗</button>
          </div>`;
        activeVivaSessionId = null;
        workspace.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
        workspace.innerHTML = `<p class="viva-error">${escapeHTML(error.message)}. Your answers are still in this session; please try again.</p><button class="secondary-button" type="button" onclick="retryVivaReport()">Retry report</button>`;
    }
}

function renderVivaList(title, items) {
    if (!Array.isArray(items) || !items.length) return "";
    return `<div class="viva-report-list"><h4>${escapeHTML(title)}</h4><ul>${items.map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ul></div>`;
}

async function retryVivaReport() {
    if (!activeVivaSessionId) return;
    await finishViva(null);
}

function resetViva() {
    activeVivaSessionId = null;
    document.getElementById("vivaWorkspace").hidden = true;
    document.getElementById("vivaWorkspace").innerHTML = "";
    document.getElementById("vivaSection").scrollIntoView({ behavior: "smooth" });
}
