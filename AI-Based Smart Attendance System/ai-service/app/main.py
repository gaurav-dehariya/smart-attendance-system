import json
import os
import re
import shutil
import tempfile
from pathlib import Path

import face_recognition
import numpy as np
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pydantic import BaseModel
from pypdf import PdfReader

load_dotenv()

MODEL_NAME = os.getenv("MODEL_NAME", "all-MiniLM-L6-v2")
FACE_MATCH_TOLERANCE = float(os.getenv("FACE_MATCH_TOLERANCE", "0.5"))
VECTOR_STORE_DIR = Path("vector_store")

app = FastAPI(title="Smart Attendance AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

embeddings = HuggingFaceEmbeddings(model_name=MODEL_NAME)


class AskRequest(BaseModel):
    question: str
    mode: str = "answer"


def save_upload_to_temp(upload: UploadFile) -> str:
    suffix = Path(upload.filename or "").suffix
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
        shutil.copyfileobj(upload.file, temp_file)
        return temp_file.name


def face_encodings_from_upload(upload: UploadFile):
    temp_path = save_upload_to_temp(upload)
    try:
        image = face_recognition.load_image_file(temp_path)
        locations = face_recognition.face_locations(image)
        encodings = face_recognition.face_encodings(image, locations)
        return [encoding.tolist() for encoding in encodings]
    finally:
        os.remove(temp_path)


def clean_note_text(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    text = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", text)
    text = re.sub(r"(?<=[a-zA-Z])(?=\d)", " ", text)
    text = re.sub(r"(?<=\d)(?=[a-zA-Z])", " ", text)
    text = re.sub(r"([.,;:!?])(?=[A-Za-z])", r"\1 ", text)
    phrase_fixes = {
        "businessintelligence": "business intelligence",
        "dataanalysis": "data analysis",
        "dataanalytics": "data analytics",
        "datascience": "data science",
        "datacareer": "data career",
        "machinelearning": "machine learning",
        "artificialintelligence": "artificial intelligence",
        "informationtechnology": "information technology",
        "decisionmaking": "decision making",
        "database": "data base",
        "youmay": "you may",
        "youmight": "you might",
        "workon": "work on",
        "askedto": "asked to",
        "projectsto": "projects to",
        "companys": "company's",
        "thepast": "the past",
        "twoyears": "two years",
        "everyday": "every day",
    }
    for bad_text, good_text in phrase_fixes.items():
        text = re.sub(bad_text, good_text, text, flags=re.IGNORECASE)
    return text


def split_sentences(text: str) -> list[str]:
    cleaned = clean_note_text(text)
    parts = re.split(r"(?<=[.!?])\s+|\n+", cleaned)
    return [part.strip(" -") for part in parts if len(part.strip()) > 25]


def important_terms(text: str, limit: int = 8) -> list[str]:
    words = re.findall(r"[A-Za-z][A-Za-z-]{3,}", clean_note_text(text).lower())
    stop_words = {
        "about", "after", "also", "because", "before", "being", "between",
        "from", "have", "into", "more", "most", "only", "over", "such",
        "that", "their", "there", "these", "this", "through", "using",
        "were", "when", "where", "which", "with", "would", "your",
    }
    counts = {}
    for word in words:
        if word not in stop_words:
            counts[word] = counts.get(word, 0) + 1
    return [word for word, _ in sorted(counts.items(), key=lambda item: item[1], reverse=True)[:limit]]


def make_tutor_answer(question: str, context: str) -> str:
    sentences = split_sentences(context)
    if not sentences:
        return "I could not find a clear answer in the uploaded notes."

    selected = sentences[:4]
    terms = important_terms(" ".join(selected), limit=5)

    answer_lines = [
        "Short answer:",
        selected[0],
        "",
        "Explanation:",
    ]

    for sentence in selected[1:]:
        answer_lines.append(f"- {sentence}")

    if terms:
        answer_lines.extend(["", "Key terms:", ", ".join(term.title() for term in terms)])

    answer_lines.extend([
        "",
        "Exam tip:",
        "Write the definition first, then add 2-3 important points from the notes.",
    ])

    return "\n".join(answer_lines)


def make_quiz(context: str) -> str:
    sentences = split_sentences(context)[:6]
    terms = important_terms(context, limit=6)

    if not sentences:
        return "I could not create a quiz because the uploaded notes do not contain enough readable text."

    quiz = ["Practice Quiz:"]
    for index, sentence in enumerate(sentences[:5], start=1):
        keyword = terms[index - 1].title() if index - 1 < len(terms) else "This Topic"
        quiz.append(f"{index}. What is the importance of {keyword}?")
        quiz.append(f"   Answer: {sentence}")

    return "\n".join(quiz)


def make_important_questions(context: str) -> str:
    sentences = split_sentences(context)[:8]
    terms = important_terms(context, limit=8)

    if not sentences:
        return "I could not create important questions because the uploaded notes do not contain enough readable text."

    output = ["Important Questions and Answers:"]
    for index, sentence in enumerate(sentences[:6], start=1):
        term = terms[index - 1].title() if index - 1 < len(terms) else "The Topic"
        output.append(f"{index}. Define / explain {term}.")
        output.append(f"   Answer: {sentence}")

    return "\n".join(output)


def load_note_documents(temp_path: str, filename: str) -> list[Document]:
    suffix = Path(filename or temp_path).suffix.lower()

    if suffix == ".pdf":
        reader = PdfReader(temp_path)
        docs = []

        for page_number, page in enumerate(reader.pages, start=1):
            text = clean_note_text(page.extract_text() or "")
            if text:
                docs.append(
                    Document(
                        page_content=text,
                        metadata={"source": filename, "page": page_number},
                    )
                )

        return docs

    if suffix in [".txt", ".md"]:
        raw_bytes = Path(temp_path).read_bytes()
        try:
            text = raw_bytes.decode("utf-8")
        except UnicodeDecodeError:
            text = raw_bytes.decode("latin-1", errors="ignore")

        return [
            Document(
                page_content=clean_note_text(text),
                metadata={"source": filename},
            )
        ]

    raise HTTPException(status_code=400, detail="Upload only PDF, TXT, or MD notes")


@app.get("/")
def root():
    return {"message": "Smart Attendance AI service is running"}


@app.post("/faces/encode")
async def encode_faces(images: list[UploadFile] = File(...)):
    all_encodings = []

    for image in images:
        encodings = face_encodings_from_upload(image)
        # During registration, use the first face from each clear image.
        if encodings:
            all_encodings.append(encodings[0])

    if not all_encodings:
        raise HTTPException(status_code=400, detail="No face found in uploaded images")

    return {"encodings": all_encodings}


@app.post("/faces/recognize")
async def recognize_faces(
    image: UploadFile = File(...),
    known_students: str = Form(...),
):
    try:
        students = json.loads(known_students)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="Invalid known_students JSON") from exc

    captured_encodings = face_encodings_from_upload(image)
    recognized = {}

    for captured_encoding in captured_encodings:
        captured_vector = np.array(captured_encoding)

        best_student = None
        best_distance = 999.0

        for student in students:
            for stored_encoding in student.get("encodings", []):
                distance = face_recognition.face_distance(
                    [np.array(stored_encoding)],
                    captured_vector,
                )[0]

                if distance < best_distance:
                    best_distance = float(distance)
                    best_student = student

        if best_student and best_distance <= FACE_MATCH_TOLERANCE:
            recognized[best_student["id"]] = {
                "id": best_student["id"],
                "name": best_student["name"],
                "rollNumber": best_student["rollNumber"],
                "distance": round(best_distance, 4),
            }

    return {
        "facesDetected": len(captured_encodings),
        "recognized": list(recognized.values()),
    }


@app.post("/rag/upload")
async def upload_document(document: UploadFile = File(...)):
    temp_path = save_upload_to_temp(document)

    try:
        docs = load_note_documents(temp_path, document.filename or "uploaded-notes")
        splitter = RecursiveCharacterTextSplitter(chunk_size=700, chunk_overlap=120)
        chunks = splitter.split_documents(docs)

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="No readable text found. If this is a scanned PDF, convert it to text PDF or upload TXT notes.",
            )

        vector_store = FAISS.from_documents(chunks, embeddings)
        if VECTOR_STORE_DIR.exists():
            shutil.rmtree(VECTOR_STORE_DIR)
        vector_store.save_local(str(VECTOR_STORE_DIR))

        return {
            "message": "Document uploaded and indexed",
            "chunks": len(chunks),
            "fileName": document.filename,
        }
    finally:
        os.remove(temp_path)


@app.post("/rag/ask")
async def ask_question(request: AskRequest):
    if not VECTOR_STORE_DIR.exists():
        raise HTTPException(status_code=400, detail="Upload notes before asking questions")

    vector_store = FAISS.load_local(
        str(VECTOR_STORE_DIR),
        embeddings,
        allow_dangerous_deserialization=True,
    )
    mode = request.mode.lower().strip()
    if mode not in ["answer", "quiz", "important"]:
        mode = "answer"

    search_query = request.question
    if mode == "quiz":
        search_query = request.question or "important concepts definitions examples"
    elif mode == "important":
        search_query = request.question or "important questions definitions key points"

    docs = vector_store.similarity_search(search_query, k=5)

    if not docs:
        return {"answer": "I could not find this in the uploaded notes.", "sources": []}

    context = "\n\n".join(clean_note_text(doc.page_content) for doc in docs if doc.page_content.strip())

    if not context:
        return {"answer": "I could not find this in the uploaded notes.", "sources": []}

    if mode == "quiz":
        answer = make_quiz(context)
    elif mode == "important":
        answer = make_important_questions(context)
    else:
        answer = make_tutor_answer(request.question, context)

    sources = [doc.metadata for doc in docs]

    return {
        "answer": answer,
        "sources": sources,
        "mode": mode,
        "note": "Answer is generated only from retrieved uploaded document content.",
    }
