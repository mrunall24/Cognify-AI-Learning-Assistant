
import os
import json
import re
import time
import uuid
from pydantic import BaseModel

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai.errors import ServerError
from pypdf import PdfReader

# Load environment variables
load_dotenv()

# Get Gemini API key
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise RuntimeError(
        "GEMINI_API_KEY is missing. Please check your .env file."
    )

# Connect to Gemini
client = genai.Client(api_key=api_key)

# Gemini model
MODEL_NAME = "gemini-3.5-flash-lite"

# Create FastAPI application
app = FastAPI(title="Cognify")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# -------------------------------
# AI VIVA PRACTICE MODE
# -------------------------------

# Temporary storage for active viva sessions
viva_sessions = {}


# Request model to start a viva
class StartVivaRequest(BaseModel):
    student_class: str
    subject: str
    topic: str
    difficulty: str
    question_count: int = 5


# Request model to submit an answer
class SubmitVivaAnswerRequest(BaseModel):
    session_id: str
    answer: str


# Request model to end a viva
class EndVivaRequest(BaseModel):
    session_id: str


# Generate content with automatic retry
def generate_with_retry(prompt, attempts=3):

    for attempt in range(attempts):
        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=prompt
            )

            return response

        except ServerError as error:

            if getattr(error, "code", None) != 503:
                raise

            if attempt == attempts - 1:
                raise HTTPException(
                    status_code=503,
                    detail=(
                        "Gemini AI is temporarily experiencing high demand. "
                        "Please try again after a few minutes."
                    )
                )

            # Wait 2, then 4 seconds before retrying
            time.sleep(2 ** (attempt + 1))


# Extract text from uploaded PDF
def read_pdf(file):

    reader = PdfReader(file.file)

    text = ""

    for page in reader.pages:
        text += page.extract_text() or ""

    return text


# Home page
@app.get("/")
def home():

    return {
        "message": "Welcome to Cognify"
    }


# Generate study material
@app.post("/generate-study")
async def generate_study(
    student_class: str = Form(...),
    subject: str = Form(...),
    chapter: str = Form(...),
    difficulty: str = Form(...),
    pdf: UploadFile = File(None)
):

    pdf_text = ""

    if pdf and pdf.filename:
        pdf_text = read_pdf(pdf)

    prompt = f"""
You are Cognify, a general-purpose AI learning assistant.

Learning Level: {student_class}
Subject / Area: {subject}
Topic / Chapter: {chapter}
Difficulty: {difficulty}

PDF content:
{pdf_text}

Create useful study material based on the information above.

Provide:
1. A short and clear explanation
2. A summary
3. 5 important concepts
4. 5 important questions
5. 5 MCQs with answers
6. 5 flashcards

Use simple language appropriate for the learner's level.

If PDF content is provided, use the PDF as the main study source.
If no PDF is provided, use your general knowledge about the topic.
"""

    try:
        response = generate_with_retry(prompt)

        return {
            "message": "Study material generated successfully",
            "result": response.text
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Study generation error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate study material. Please try again."
        )


# Generate test
@app.post("/generate-test")
async def generate_test(
    student_class: str = Form(...),
    subject: str = Form(...),
    chapter: str = Form(...),
    difficulty: str = Form(...),
    pdf: UploadFile = File(None)
):

    pdf_text = ""

    if pdf and pdf.filename:
        pdf_text = read_pdf(pdf)

    prompt = f"""
You are Cognify.

Create exactly 20 multiple-choice questions.

Learning Level: {student_class}
Subject: {subject}
Topic: {chapter}
Difficulty: {difficulty}

PDF content:
{pdf_text}

Return ONLY valid JSON.

Use exactly this format:

{{
  "questions": [
    {{
      "question": "Question text",
      "options": {{
        "A": "Option A",
        "B": "Option B",
        "C": "Option C",
        "D": "Option D"
      }},
      "answer": "B"
    }}
  ]
}}

Rules:
- Exactly 20 questions.
- Every question must have A, B, C and D.
- "answer" must contain only A, B, C or D.
- No explanations.
- No markdown.
- No text outside the JSON.
"""

    try:
        response = generate_with_retry(prompt)

        result_text = response.text or ""

        # Remove possible Markdown code fences
        result_text = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            result_text.strip(),
            flags=re.IGNORECASE
        )

        result = json.loads(result_text)

        return result

    except HTTPException:
        raise

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=502,
            detail="AI generated an invalid test format. Please try again."
        )

    except Exception as error:
        print("Test generation error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate test. Please try again."
        )
# -------------------------------
# START AI VIVA SESSION
# -------------------------------

@app.post("/start-viva")
async def start_viva(request: StartVivaRequest):

    if request.question_count < 1 or request.question_count > 20:
        raise HTTPException(
            status_code=400,
            detail="Question count must be between 1 and 20."
        )

    session_id = str(uuid.uuid4())

    prompt = f"""
You are Cognify, an AI viva examiner.

Student Level: {request.student_class}
Subject: {request.subject}
Topic: {request.topic}
Difficulty: {request.difficulty}

Generate ONE clear viva question.

Rules:
1. Ask only one question.
2. Do not provide the answer.
3. Match the selected difficulty.
4. Keep the question relevant to the topic.
5. Return only the question text.
"""

    try:
        response = generate_with_retry(prompt)

        question = (response.text or "").strip()

        if not question:
            raise HTTPException(
                status_code=502,
                detail="Unable to generate the first viva question."
            )

        viva_sessions[session_id] = {
            "student_class": request.student_class,
            "subject": request.subject,
            "topic": request.topic,
            "difficulty": request.difficulty,
            "question_count": request.question_count,
            "current_question": question,
            "questions_asked": 1,
            "answers": [],
            "completed": False
        }

        return {
            "message": "Viva started successfully",
            "session_id": session_id,
            "question_number": 1,
            "total_questions": request.question_count,
            "question": question
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Viva start error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to start viva. Please try again."
        )
    
    
# -------------------------------
# SUBMIT VIVA ANSWER
# -------------------------------

@app.post("/submit-viva-answer")
async def submit_viva_answer(request: SubmitVivaAnswerRequest):

    session = viva_sessions.get(request.session_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Viva session not found."
        )

    if session["completed"]:
        raise HTTPException(
            status_code=400,
            detail="This viva session is already completed."
        )

    if not request.answer.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter an answer."
        )

    current_question = session["current_question"]

    prompt = f"""
You are Cognify, an AI viva examiner.

Student Level: {session["student_class"]}
Subject: {session["subject"]}
Topic: {session["topic"]}
Difficulty: {session["difficulty"]}

Question asked:
{current_question}

Student's answer:
{request.answer}

Evaluate the student's answer.

Return ONLY valid JSON in this exact format:

{{
    "score": 7,
    "feedback": "Your answer is mostly correct.",
    "strengths": ["Correct explanation"],
    "improvements": ["Add more technical details"],
    "next_question": "What is another related concept?"
}}

Rules:
1. Score must be between 0 and 10.
2. Give fair marks based on correctness.
3. Feedback should be clear and constructive.
4. Mention strengths and missing concepts.
5. Ask one relevant next viva question.
6. Adapt the next question to the student's answer.
7. Do not provide the answer to the next question.
8. Return only valid JSON without Markdown.
"""

    try:
        response = generate_with_retry(prompt)

        result_text = (response.text or "").strip()

        # Remove Markdown code fences if present
        result_text = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            result_text,
            flags=re.IGNORECASE
        )

        evaluation = json.loads(result_text)

        score = evaluation.get("score")

        if (
            not isinstance(score, (int, float))
            or isinstance(score, bool)
            or not 0 <= score <= 10
        ):
            raise ValueError("Invalid score generated by AI.")

        # Store the submitted answer and evaluation
        session["answers"].append({
            "question": current_question,
            "answer": request.answer,
            "score": score,
            "feedback": evaluation.get("feedback", ""),
            "strengths": evaluation.get("strengths", []),
            "improvements": evaluation.get("improvements", [])
        })

        # Check whether all questions have been asked
        if session["questions_asked"] >= session["question_count"]:

            session["completed"] = True

            return {
                "message": "Viva questions completed.",
                "evaluation": evaluation,
                "completed": True,
                "next_question": None,
                "question_number": session["questions_asked"],
                "total_questions": session["question_count"]
            }

        # Generate the next question
        next_question = evaluation.get("next_question")

        if not isinstance(next_question, str) or not next_question.strip():
            raise ValueError("AI did not generate a valid next question.")

        next_question = next_question.strip()

        session["current_question"] = next_question
        session["questions_asked"] += 1

        return {
            "message": "Answer evaluated successfully.",
            "evaluation": evaluation,
            "completed": False,
            "next_question": next_question,
            "question_number": session["questions_asked"],
            "total_questions": session["question_count"]
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Viva evaluation error:", error)

        raise HTTPException(
            status_code=502,
            detail="Unable to evaluate answer. Please try again."
        )

# -------------------------------
# END VIVA AND GENERATE REPORT
# -------------------------------

@app.post("/end-viva")
async def end_viva(request: EndVivaRequest):

    session = viva_sessions.get(request.session_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Viva session not found."
        )

    if not session["answers"]:
        raise HTTPException(
            status_code=400,
            detail="No answers submitted yet."
        )

    answers = session["answers"]

    total_score = sum(item["score"] for item in answers)
    answered_questions = len(answers)
    average_score = round(total_score / answered_questions, 2)

    prompt = f"""
You are Cognify, an AI viva examiner.

Analyze this student's viva performance.

Subject: {session["subject"]}
Topic: {session["topic"]}
Difficulty: {session["difficulty"]}

Viva answers and evaluations:
{json.dumps(answers, indent=2)}

Average score: {average_score}/10

Generate a final performance report.

Return ONLY valid JSON in this format:

{{
    "performance": "Good",
    "summary": "The student demonstrated good understanding.",
    "strengths": ["Concept understanding"],
    "weaknesses": ["Needs more technical detail"],
    "suggestions": [
        "Revise important concepts",
        "Practice explaining answers"
    ]
}}

Use these performance categories:
Excellent, Very Good, Good, Average, Needs Improvement.

Be constructive and accurate.
Return only valid JSON without Markdown.
"""

    try:
        response = generate_with_retry(prompt)

        result_text = (response.text or "").strip()

        result_text = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            result_text,
            flags=re.IGNORECASE
        )

        report = json.loads(result_text)

        session["completed"] = True

        return {
            "message": "Viva report generated successfully.",
            "subject": session["subject"],
            "topic": session["topic"],
            "total_questions": session["question_count"],
            "answered_questions": answered_questions,
            "total_score": total_score,
            "maximum_score": answered_questions * 10,
            "average_score": average_score,
            "report": report
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Viva report error:", error)

        raise HTTPException(
            status_code=502,
            detail="Unable to generate viva report. Please try again."
        )
