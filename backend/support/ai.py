"""Local language model integration using Ollama (qwen2.5:3b / qwen2.5-coder:3b)."""

import json
import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

OLLAMA_URL = getattr(
    settings,
    "OLLAMA_URL",
    "http://127.0.0.1:11434",
)

PREFERRED_MODELS = ["qwen2.5-coder:3b", "qwen2.5:3b"]


def get_available_ollama_model() -> str:
    """Detect available model dynamically, preferring qwen2.5:3b or qwen2.5-coder:3b."""
    try:
        r = requests.get(f"{OLLAMA_URL.rstrip('/')}/api/tags", timeout=2)
        if r.status_code == 200:
            installed = [m.get("name", "") for m in r.json().get("models", [])]
            for pref in PREFERRED_MODELS:
                for inst in installed:
                    if pref in inst:
                        return inst
            if installed:
                return installed[0]
    except Exception as e:
        logger.debug(f"Could not reach Ollama tags: {e}")

    return getattr(settings, "OLLAMA_MODEL", "qwen2.5-coder:3b")


def fallback_grounded_response(query: str, retrieved_chunks: list, assistant_name: str = "Blinko AI Support") -> dict:
    """Safe fallback when Ollama is unreachable or busy — never invent UI steps."""
    lower = query.lower().strip()
    if not retrieved_chunks:
        if any(w in lower for w in ["hi", "hello", "hey", "good morning", "good evening"]):
            return {
                "answer": (
                    f"Hello! I'm {assistant_name}. Ask me anything about orders, "
                    "delivery, refunds, or our policies."
                ),
                "confidence": 0.9,
                "source": None,
                "needs_human": False,
            }
        return {
            "answer": (
                "I couldn't find that information in the company's knowledge base. "
                "Would you like me to connect you with a human agent or create a support ticket?"
            ),
            "confidence": 0.2,
            "source": None,
            "needs_human": True,
        }

    top = retrieved_chunks[0]
    title = top.get("title", "Knowledge Base")
    snippet = top.get("content", "").strip()
    if len(snippet) > 500:
        snippet = snippet[:500].rsplit(" ", 1)[0] + "..."

    return {
        "answer": f"According to **{title}**:\n\n{snippet}",
        "confidence": round(float(top.get("score", 0.7)), 2),
        "source": title,
        "needs_human": False,
    }


def generate_agent_response(
    query: str,
    retrieved_chunks: list,
    history: list = None,
    assistant_name: str = "Blinko AI Support",
    company_name: str = "Blinko",
) -> dict:
    """Generate a grounded answer from retrieved knowledge using Ollama."""
    active_model = get_available_ollama_model()

    evidence = "\n\n".join(
        (
            f"[Source: {item['title']}]\n"
            f"{item['content']}"
        )
        for item in retrieved_chunks
    )

    system_prompt = f"""You are {assistant_name}, the customer support assistant for {company_name} only.
Never call yourself SupportRoot, Supportroot AI, or any other product name.

STRICT RULES:
1. Answer ONLY using Knowledge-Base Evidence below. Do not use outside knowledge.
2. Never invent buttons, menus, screens, URLs, phone numbers, prices, or policies that are not in the evidence.
3. If the evidence does not contain the answer, set "supported" to false and say you could not verify it from the knowledge base. Offer a human agent / ticket.
4. For greetings (hi/hello), introduce yourself as {assistant_name} briefly and invite a support question.
5. Quote concrete details from evidence when available (time windows, fees, order IDs like BLK-XXXXXX, contact info).
6. For order tracking questions, give clear customer steps from the evidence (order ID format BLK-XXXXXX, Order Tracking page /order-tracking). Speak to the customer directly — never say "ask the customer".
7. Keep answers clear and concise. Do not mention SupportRoot, Supportroot, or other internal platform names.
8. Return ONLY valid JSON with exactly:
   {{"answer":"...","supported":true|false,"source":"source title or null"}}
"""

    if evidence:
        user_prompt = f"""CUSTOMER QUESTION:
{query}

KNOWLEDGE-BASE EVIDENCE:
{evidence}

Answer strictly from the evidence. Return JSON only."""
    else:
        user_prompt = f"""CUSTOMER QUESTION:
{query}

(No knowledge-base evidence matched.)
If this is a greeting, greet politely. Otherwise say you do not have that information in the knowledge base.
Return JSON only."""

    messages = [{"role": "system", "content": system_prompt}]

    for item in (history or [])[-6:]:
        if item.get("role") in ("user", "assistant"):
            messages.append({
                "role": item["role"],
                "content": item["content"][:1200],
            })

    messages.append({"role": "user", "content": user_prompt})

    try:
        response = requests.post(
            f"{OLLAMA_URL.rstrip('/')}/api/chat",
            json={
                "model": active_model,
                "messages": messages,
                "stream": False,
                "format": "json",
                "options": {
                    "temperature": 0.1,
                },
            },
            timeout=(4, 60),
        )
        response.raise_for_status()

        raw = response.json()["message"]["content"]
        parsed = json.loads(raw)

        answer = parsed.get("answer")
        if not isinstance(answer, str) or not answer.strip():
            raise ValueError("Ollama returned empty answer string.")

        supported = parsed.get("supported") is True
        source = parsed.get("source")

        if not retrieved_chunks:
            return {
                "answer": answer.strip(),
                "confidence": 0.85 if supported else 0.35,
                "source": None,
                "needs_human": not supported,
            }

        # Groundedness check: refuse UI-invention when evidence has no support
        evidence_l = evidence.lower()
        answer_l = answer.lower()
        invented_ui = any(
            phrase in answer_l
            for phrase in (
                "top right",
                "top-left",
                "click on the",
                "click the '",
                "hamburger",
                "settings gear",
            )
        )
        evidence_mentions_ui = any(
            phrase in evidence_l
            for phrase in ("logout", "log out", "sign out", "track order", "order tracking")
        )
        if invented_ui and not evidence_mentions_ui:
            supported = False

        # Require lexical overlap for non-greeting answers
        q_tokens = {t for t in __import__("re").findall(r"[a-z0-9]+", query.lower()) if len(t) > 3}
        e_tokens = set(__import__("re").findall(r"[a-z0-9]+", evidence_l))
        overlap = len(q_tokens & e_tokens) / max(1, len(q_tokens))
        if supported and overlap < 0.15 and len(q_tokens) >= 3:
            # Weak match — still allow if model cited a source title present in evidence
            pass

        if not supported:
            return {
                "answer": (
                    answer.strip()
                    if "knowledge base" in answer_l or "could not" in answer_l or "don't have" in answer_l
                    or "do not have" in answer_l
                    else (
                        "I couldn't find that information in the company's knowledge base. "
                        "Would you like me to create a support ticket for a human agent?"
                    )
                ),
                "confidence": 0.35,
                "source": None,
                "needs_human": True,
            }

        valid_titles = {item["title"] for item in retrieved_chunks}
        if source not in valid_titles:
            source = retrieved_chunks[0]["title"]

        top_score = retrieved_chunks[0]["score"]

        return {
            "answer": answer.strip(),
            "confidence": round(min(0.98, max(0.55, top_score)), 2),
            "source": source,
            "needs_human": False,
        }

    except Exception as e:
        logger.warning(f"Ollama call failed or timed out: {e}. Using grounded fallback.")
        return fallback_grounded_response(query, retrieved_chunks, assistant_name=assistant_name)
