"""BioBench application backend."""

import math
import sqlite3
from pathlib import Path

from flask import Flask, jsonify, request, render_template

from bio.dna import (
    analyze_sequence,
    reverse_complement,
    transcribe_to_rna,
)
from bio.protein import translate_sequence
from lab.calculations import (
    molarity,
    dilution,
    required_mass,
    solve_molarity,
)

app = Flask(__name__)

DATABASE = Path(app.instance_path) / "biobench.db"

TOOLS = {
    "dna-analysis": {
        "operation": "dna_analysis",
        "title": "DNA Sequence Analysis",
        "category": "Molecular Biology",
    },
    "reverse-complement": {
        "operation": "reverse_complement",
        "title": "Reverse Complement",
        "category": "Molecular Biology",
    },
    "transcription": {
        "operation": "transcription",
        "title": "DNA Transcription",
        "category": "Molecular Biology",
    },
    "protein-translation": {
        "operation": "protein_translation",
        "title": "Protein Translation",
        "category": "Molecular Biology",
    },
    "molarity": {
        "operation": "molarity",
        "title": "Molarity Calculator",
        "category": "Biochemistry",
    },
    "dilution": {
        "operation": "dilution",
        "title": "Dilution Calculator",
        "category": "Biochemistry",
    },
    "required-mass": {
        "operation": "required_mass",
        "title": "Required Mass Calculator",
        "category": "Biochemistry",
    },
}


def get_db():
    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def initialise_database():
    with get_db() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS likes (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                total INTEGER NOT NULL DEFAULT 0
            )
        """)
        db.execute("""
            INSERT OR IGNORE INTO likes (id, total)
            VALUES (1, 0)
        """)


initialise_database()


def get_number(data, key):
    try:
        value = float(data[key])
    except (KeyError, TypeError, ValueError):
        raise ValueError(f"'{key}' must be a valid number.")

    if not math.isfinite(value):
        raise ValueError(f"'{key}' must be a finite number.")

    return value


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/tools/<slug>")
def tool_page(slug):
    tool = TOOLS.get(slug)

    if tool is None:
        return "Tool not found", 404

    return render_template("tool.html", tool=tool)


@app.get("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "application": "BioBench",
    })


@app.get("/api/likes")
def get_likes():
    with get_db() as db:
        row = db.execute(
            "SELECT total FROM likes WHERE id = 1"
        ).fetchone()

    return jsonify({"total": row["total"]})


@app.post("/api/likes")
def add_like():
    with get_db() as db:
        db.execute("""
            UPDATE likes
            SET total = total + 1
            WHERE id = 1
        """)

        row = db.execute(
            "SELECT total FROM likes WHERE id = 1"
        ).fetchone()

    return jsonify({
        "success": True,
        "total": row["total"],
    })


@app.post("/api/analyze")
def analyze():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required."}), 400

    operation = data.get("operation")

    try:
        if operation == "dna_analysis":
            result = analyze_sequence(data.get("sequence", ""))

        elif operation == "reverse_complement":
            result = reverse_complement(data.get("sequence", ""))

        elif operation == "transcription":
            result = transcribe_to_rna(data.get("sequence", ""))

        elif operation == "protein_translation":
            result = translate_sequence(data.get("sequence", ""))

        elif operation == "molarity":
            if isinstance(data.get("known"), dict):
                result = solve_molarity(
                    data["known"],
                    data.get("solve_for"),
                )
            else:
                result = molarity(
                    get_number(data, "mass_g"),
                    get_number(data, "molecular_weight_g_mol"),
                    get_number(data, "volume_l"),
                )

        elif operation == "dilution":
            result = dilution(
                get_number(data, "stock_m"),
                get_number(data, "target_m"),
                get_number(data, "final_volume_l"),
            )

        elif operation == "required_mass":
            result = required_mass(
                get_number(data, "target_m"),
                get_number(data, "molecular_weight_g_mol"),
                get_number(data, "volume_l"),
            )

        else:
            return jsonify({
                "error": "Unknown or missing operation."
            }), 400

        return jsonify({
            "success": True,
            "operation": operation,
            "result": result,
        })

    except (ValueError, TypeError) as error:
        return jsonify({
            "success": False,
            "error": str(error),
        }), 400


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False,
    )
