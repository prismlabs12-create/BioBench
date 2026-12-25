"""BioBench application backend."""

import math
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
)

app = Flask(__name__)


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


@app.get("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "application": "BioBench",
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
    app.run(host="127.0.0.1", port=5000, debug=False)
